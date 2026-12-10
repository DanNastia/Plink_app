"""Run against Vite production preview with Python Playwright and Chromium."""
import asyncio
import os

from playwright.async_api import async_playwright, expect

URL = os.getenv("PLINK_URL", "http://127.0.0.1:4173/Plink_app/")


def button(page, name):
    return page.get_by_role("button", name=name, exact=True)


async def open_tab(context):
    page = await context.new_page()
    await page.goto(URL)
    return page


async def saved(page):
    return await page.evaluate("JSON.parse(localStorage.getItem('plink.v1'))")


async def draft(page, amount, comment, income=False):
    await button(page, "+ Доход" if income else "− Расход").click()
    form = page.locator("form:visible")
    await form.get_by_placeholder("0,00").fill(str(amount))
    await form.locator("select").select_option("stipend" if income else "food")
    await form.get_by_label("Комментарий").fill(comment)


async def submit(page, income=False):
    await button(page, "Добавить доход" if income else "Добавить расход").click()
    await expect(page.get_by_text("Доход добавлен" if income else "Расход добавлен",
                                  exact=True)).to_be_visible()


async def setup(browser):
    context = await browser.new_context(viewport={"width": 360, "height": 800})
    a = await open_tab(context)
    await button(a, "Начать пользоваться").click()
    await draft(a, 1000, "Доход", income=True)
    await submit(a, income=True)
    await a.reload()
    b = await open_tab(context)
    for page in (a, b):
        await expect(page.locator(".summary dd").first).to_have_text("1 000 ₽")
    return context, a, b


async def hold_lock(page):
    await page.evaluate("""() => new Promise(ready => {
      navigator.locks.request('plink.v1', () => new Promise(release => {
        window.releaseTestLock = release
        ready()
      }))
    })""")


async def release_after_both_queued(page):
    async with asyncio.timeout(10):
        while True:
            pending = await page.evaluate("""async () =>
                (await navigator.locks.query()).pending.filter(lock => lock.name === 'plink.v1').length""")
            if pending == 2:
                break
            await asyncio.sleep(0.01)
    await page.evaluate("window.releaseTestLock()")


async def expenses(browser, order):
    context, a, b = await setup(browser)
    income_id = (await saved(a))["transactions"][0]["id"]
    await draft(a, 100, "А")
    await draft(b, 50, "Б")
    if order == "parallel":
        for page in (a, b):
            await page.evaluate("""() => window.addEventListener('storage',
                event => event.stopImmediatePropagation(), true)""")
        await hold_lock(a)
        await asyncio.gather(submit(a), submit(b), release_after_both_queued(a))
    else:
        first, second = (a, b) if order == "AB" else (b, a)
        await submit(first)
        first_id = (await saved(first))["transactions"][-1]["id"]
        await expect(second.locator(".summary dd").first).to_have_text("900 ₽" if first == a else "950 ₽")
        form = second.locator("form:visible")
        await expect(form.get_by_placeholder("0,00")).to_have_value("50" if first == a else "100")
        await expect(form.get_by_label("Комментарий")).to_have_value("Б" if first == a else "А")
        await submit(second)
    entries = (await saved(a))["transactions"]
    ids = {e["id"] for e in entries}
    assert len(entries) == len(ids) == 3 and income_id in ids
    if order != "parallel":
        assert first_id in ids
    assert {e["comment"]: e["amountKop"] for e in entries} == {"Доход": 100000, "А": 10000, "Б": 5000}
    for page in (a, b):
        await page.reload()
        await expect(page.locator(".summary dd").first).to_have_text("850 ₽")
        await button(page, "История").click()
        await expect(page.locator("section:visible li")).to_have_count(3)
        assert (await saved(page))["transactions"] == entries
    print(order, [(e["comment"], e["id"]) for e in entries], flush=True)
    await context.close()


async def payments(browser):
    context, a, b = await setup(browser)
    for page in (a, b):
        await button(page, "Платежи").click()
    await a.get_by_text("Добавить платёж", exact=True).click()
    form = a.locator("details form:visible")
    await form.get_by_label("Название").fill("Жильё")
    await form.get_by_placeholder("0,00").fill("100")
    await form.locator("select").select_option("home")
    await form.get_by_label("Срок оплаты").fill("2026-12-10")
    await button(a, "Сохранить платёж").click()
    await expect(button(b, "Оплатить")).to_be_visible()
    await hold_lock(a)
    await asyncio.gather(button(a, "Оплатить").evaluate("el => el.click()"),
                         button(b, "Оплатить").evaluate("el => el.click()"),
                         release_after_both_queued(a))
    for page in (a, b):
        await expect(page.locator(".plan")).to_contain_text("Оплачено")
        await expect(page.locator(".plan + small")).not_to_have_text("")
    messages = [await page.locator(".plan + small").inner_text() for page in (a, b)]
    assert set(messages) == {"Платёж оплачен.", "Этот платёж уже обработан."}
    for page in (a, b):
        await page.reload()
        data = await saved(page)
        assert len(data["transactions"]) == 2 and len(data["obligations"]) == 1
        assert data["obligations"][0]["paidTransactionId"] == data["transactions"][1]["id"]
        await expect(page.locator(".summary dd").first).to_have_text("900 ₽")
    print("payment", messages, flush=True)
    await context.close()


async def failure_and_offline(browser):
    context, a, b = await setup(browser)
    original = await saved(a)
    assert "customCategories" not in original and "budgetId" not in original
    await a.evaluate("navigator.serviceWorker.ready")
    await a.reload()
    await a.wait_for_function("navigator.serviceWorker.controller !== null")
    await draft(a, 100, "Офлайн")
    await a.evaluate("""() => {
      window.originalWrite = Storage.prototype.setItem
      Storage.prototype.setItem = () => { throw new DOMException('QuotaExceededError') }
    }""")
    await button(a, "Добавить расход").click()
    await expect(a.get_by_role("alert")).to_contain_text("Не удалось сохранить")
    assert await saved(b) == original
    await expect(a.get_by_placeholder("0,00").first).to_have_value("100")
    await a.evaluate("() => { Storage.prototype.setItem = window.originalWrite }")
    await context.set_offline(True)
    await submit(a)
    await a.reload()
    await expect(a.locator(".summary dd").first).to_have_text("900 ₽")
    assert (await saved(a))["transactions"][-1]["comment"] == "Офлайн"
    print("legacy, quota, offline PASS", flush=True)
    await context.close()


async def reset(browser):
    context, a, b = await setup(browser)
    await draft(a, 100, "Старый черновик")
    await button(b, "Операция").click()
    await button(b, "Начать бюджет заново").click()
    dialog = b.get_by_role("dialog")
    await dialog.get_by_label("Новый начальный остаток").fill("0")
    await dialog.get_by_role("checkbox").check()
    await button(b, "Удалить данные и начать заново").click()
    await expect(a.get_by_text("Продолжить с новым бюджетом")).to_be_visible()
    await button(a, "Добавить расход").click()
    await expect(a.locator("form:visible [role=alert]")).to_contain_text("начат новый бюджет")
    assert not (await saved(a))["transactions"]
    await expect(a.locator("form:visible").get_by_label("Комментарий")).to_have_value("Старый черновик")
    print("reset PASS", flush=True)
    await context.close()


async def categories(browser):
    context, a, b = await setup(browser)
    for page in (a, b):
        await draft(page, 10, "Кофе")
        await page.locator("form:visible select").select_option("+new")
        await page.get_by_label("Название категории").fill("Кофе")
    await hold_lock(a)
    await asyncio.gather(button(a, "Добавить").click(), button(b, "Добавить").click(),
                         release_after_both_queued(a))
    for page in (a, b):
        await expect(page.get_by_label("Название категории")).to_have_count(0)
    custom = (await saved(a))["customCategories"]["expense"]
    assert len(custom) == 1 and custom[0][1] == "Кофе"
    for page in (a, b):
        await expect(page.locator("form:visible select")).to_have_value(custom[0][0])
    await context.close()
    print("category PASS", flush=True)


async def unavailable(browser):
    context, a, b = await setup(browser)
    original = await saved(a)
    await draft(a, 100, "Черновик")
    await a.evaluate("Object.defineProperty(navigator, 'locks', {value: undefined})")
    await button(a, "Добавить расход").click()
    await expect(a.get_by_role("alert")).to_contain_text("Web Locks")
    assert await saved(b) == original
    await expect(a.locator("form:visible").get_by_label("Комментарий")).to_have_value("Черновик")
    await context.close()
    print("no locks PASS", flush=True)


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        print("Chromium", browser.version, flush=True)
        for order in ("AB", "BA", "parallel"):
            await expenses(browser, order)
        await payments(browser)
        await failure_and_offline(browser)
        await reset(browser)
        await categories(browser)
        await unavailable(browser)
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())

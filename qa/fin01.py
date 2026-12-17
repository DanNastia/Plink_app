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


async def navigate(page, section):
    await button(page.get_by_role("navigation", name="Разделы Plink"), section).click()
    await expect(page.get_by_role("heading", name=section, exact=True)).to_be_visible()


def active_form(page):
    return page.get_by_role("region", name="Добавить операцию").locator("form:visible")


async def operation(page, mode):
    await navigate(page, "Операции")
    await button(page.get_by_role("group", name="Режим формы"), mode).click()
    return active_form(page)


async def draft(page, amount, comment, income=False):
    form = await operation(page, "Доход" if income else "Расход")
    await form.get_by_label("Сумма").fill(str(amount))
    await form.get_by_role("combobox").select_option("stipend" if income else "food")
    await form.get_by_label("Комментарий").fill(comment)


async def new_category(page):
    form = active_form(page)
    await form.get_by_role("combobox").select_option("+new")
    await form.get_by_label("Название категории").fill("Кофе")


async def submit(page, income=False):
    form = active_form(page)
    await button(form, "Добавить доход" if income else "Добавить расход").click()
    await expect(form.get_by_role("status")).to_have_text(
        "Доход добавлен" if income else "Расход добавлен"
    )


async def prepare_payment(a, b):
    await navigate(b, "Операции")
    form = await operation(a, "Платёж")
    await form.get_by_label("Название").fill("Жильё")
    await form.get_by_label("Сумма").fill("100")
    await form.get_by_role("combobox").select_option("home")
    await form.get_by_label("Срок оплаты").fill("2026-12-10")
    await button(form, "Сохранить платёж").click()
    await expect(form.get_by_role("status")).to_have_text("Платёж добавлен успешно!")
    for page in (a, b):
        await expect(button(page, "Оплатить")).to_be_visible()


async def setup(context):
    a = await open_tab(context)
    await button(a, "Начать пользоваться").click()
    await draft(a, 1000, "Доход", income=True)
    await submit(a, income=True)
    await a.reload()
    b = await open_tab(context)
    for page in (a, b):
        await expect(page.locator(".summary dd").first).to_have_text("1 000 ₽")
    return a, b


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


async def expenses(context, order):
    a, b = await setup(context)
    income = (await saved(a))["transactions"][0]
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
        form = active_form(second)
        await expect(form.get_by_placeholder("0,00")).to_have_value("50" if first == a else "100")
        await expect(form.get_by_label("Комментарий")).to_have_value("Б" if first == a else "А")
        await submit(second)
    entries = (await saved(a))["transactions"]
    ids = {e["id"] for e in entries}
    assert len(entries) == len(ids) == 3 and income in entries
    if order != "parallel":
        assert first_id in ids
    assert {e["comment"]: e["amountKop"] for e in entries} == {"Доход": 100000, "А": 10000, "Б": 5000}
    for page in (a, b):
        if order != "parallel":
            await expect(page.locator(".summary dd").first).to_have_text("850 ₽")
        assert (await saved(page))["transactions"] == entries
        await page.reload()
        await expect(page.locator(".summary dd").first).to_have_text("850 ₽")
        await navigate(page, "Аналитика")
        history = page.locator("section").filter(
            has=page.get_by_role("heading", name="История операций", exact=True)
        )
        await expect(history.get_by_role("listitem")).to_have_count(3)
        assert (await saved(page))["transactions"] == entries
    print(order, [(e["comment"], e["id"]) for e in entries], flush=True)


async def payments(context):
    a, b = await setup(context)
    await prepare_payment(a, b)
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


async def failure_and_offline(context):
    a, b = await setup(context)
    original = await saved(a)
    assert "customCategories" not in original and "budgetId" not in original
    await a.evaluate("navigator.serviceWorker.ready")
    await a.reload()
    await a.wait_for_function("navigator.serviceWorker.controller !== null")
    await draft(a, 100, "Офлайн")
    await a.evaluate("""() => {
      window.originalWrite = Storage.prototype.setItem
      Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
    }""")
    await button(a, "Добавить расход").click()
    await expect(a.get_by_role("alert")).to_contain_text("Не удалось сохранить")
    assert await saved(b) == original
    await expect(active_form(a).get_by_label("Сумма")).to_have_value("100")
    await expect(active_form(a).get_by_label("Комментарий")).to_have_value("Офлайн")
    await a.evaluate("() => { Storage.prototype.setItem = window.originalWrite }")
    await context.set_offline(True)
    await submit(a)
    await a.reload()
    await expect(a.locator(".summary dd").first).to_have_text("900 ₽")
    assert (await saved(a))["transactions"][-1]["comment"] == "Офлайн"
    print("legacy, quota, offline PASS", flush=True)


async def reset(context):
    a, b = await setup(context)
    await draft(a, 100, "Старый черновик")
    await navigate(b, "Операции")
    await button(b, "Начать бюджет заново").click()
    dialog = b.get_by_role("dialog")
    await dialog.get_by_label("Новый начальный остаток").fill("0")
    await dialog.get_by_role("checkbox").check()
    await button(b, "Удалить данные и начать заново").click()
    await expect(a.get_by_text("Продолжить с новым бюджетом")).to_be_visible()
    await button(a, "Добавить расход").click()
    await expect(active_form(a).get_by_role("alert")).to_contain_text("начат новый бюджет")
    assert not (await saved(a))["transactions"]
    await expect(active_form(a).get_by_label("Комментарий")).to_have_value("Старый черновик")
    print("reset PASS", flush=True)


async def categories(context):
    a, b = await setup(context)
    for page in (a, b):
        await draft(page, 10, "Кофе")
        await new_category(page)
    await hold_lock(a)
    await asyncio.gather(button(a, "Добавить").click(), button(b, "Добавить").click(),
                         release_after_both_queued(a))
    for page in (a, b):
        await expect(page.get_by_label("Название категории")).to_have_count(0)
    custom = (await saved(a))["customCategories"]["expense"]
    assert len(custom) == 1 and custom[0][1] == "Кофе"
    for page in (a, b):
        await expect(active_form(page).get_by_label("Сумма")).to_have_value("10")
        await expect(active_form(page).get_by_label("Комментарий")).to_have_value("Кофе")
        await expect(active_form(page).get_by_role("combobox")).to_have_value(custom[0][0])
    print("category PASS", flush=True)


async def unavailable(context):
    a, b = await setup(context)
    original = await saved(a)
    await draft(a, 100, "Черновик")
    await a.evaluate("Object.defineProperty(navigator, 'locks', {value: undefined})")
    await button(a, "Добавить расход").click()
    await expect(a.get_by_role("alert")).to_contain_text("Web Locks")
    assert await saved(b) == original
    await expect(active_form(a).get_by_label("Комментарий")).to_have_value("Черновик")
    print("no locks PASS", flush=True)


async def run(browser, scenario, *args):
    async with await browser.new_context(viewport={"width": 360, "height": 800}) as context:
        await scenario(context, *args)


async def main():
    async with async_playwright() as pw:
        async with await pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH")) as browser:
            print("Chromium", browser.version, flush=True)
            for order in ("AB", "BA", "parallel"):
                await run(browser, expenses, order)
            await run(browser, payments)
            await run(browser, failure_and_offline)
            await run(browser, reset)
            await run(browser, categories)
            await run(browser, unavailable)


if __name__ == "__main__":
    asyncio.run(main())

"""Run with Python Playwright against the Plink preview in a fresh profile."""
import os
from playwright.sync_api import sync_playwright, expect

URL = os.getenv("PLINK_URL", "http://127.0.0.1:4173/Plink_app/")
SUCCESS = "Платёж добавлен успешно!"


def check(browser, width, theme):
    page = browser.new_page(viewport={"width": width, "height": 900})
    page.add_init_script("localStorage.setItem('plink.welcomeSeen.v1', '1')")
    page.add_init_script(f"localStorage.setItem('plink.theme', '{theme}')")
    page.goto(URL)
    page.locator("nav button").filter(has_text="Операции").click()
    assert page.evaluate("document.documentElement.dataset.theme") == theme
    tabs = page.locator(".operation-form .switch")
    tabs.get_by_text("Платёж").click()
    form = page.locator(".operation-form form:visible")
    errors = form.locator(".input-error:visible")
    status = form.locator("[role=status]")
    submit = form.get_by_role("button")
    title = form.get_by_label("Название")
    amount = form.get_by_placeholder("0,00")
    category = form.locator("select")
    date = form.locator("input[type=date]")

    def saved(key):
        return page.evaluate("key => JSON.parse(localStorage['plink.v1'])[key]", key)

    def fill(name):
        title.fill(name)
        amount.fill("1200")
        category.select_option(index=1)
        date.fill("2030-10-25")

    expect(errors).to_have_count(0)
    fill("Интернет")
    submit.click()
    expect(status).to_contain_text("Платёж")
    expect(errors).to_have_count(0)
    expect(status).to_have_text(SUCCESS)
    expect(form.locator(".operation-success:visible")).to_have_count(1)
    expect(form.locator(":user-invalid")).to_have_count(0)
    for field in (title, amount, category, date):
        expect(field).to_have_value("")
    if os.getenv("PLINK_SCREENSHOT") and theme == "light":
        page.screenshot(path=f"{os.environ['PLINK_SCREENSHOT']}-{width}.png")

    submit.click()
    expect(errors).to_have_count(4)
    expect(status).to_be_empty()
    title.fill("Телефон")
    expect(errors).to_have_count(3)
    amount.fill("0")
    expect(errors).to_have_count(3)
    amount.fill("300")
    expect(errors).to_have_count(2)
    category.select_option(index=1)
    expect(errors).to_have_count(1)
    date.fill("2030-10-26")
    expect(errors).to_have_count(0)
    submit.dblclick()
    expect(status).to_have_text(SUCCESS)
    expect(errors).to_have_count(0)
    assert [item["title"] for item in saved("obligations")] == ["Интернет", "Телефон"]

    title.fill("Аренда")
    expect(status).to_be_empty()
    fill("Аренда")
    chosen = category.input_value()
    page.evaluate("""() => {
      const set = Storage.prototype.setItem
      Storage.prototype.setItem = function(key, value) {
        if (key === 'plink.v1') {
          Storage.prototype.setItem = set
          throw new DOMException('Full', 'QuotaExceededError')
        }
        set.call(this, key, value)
      }
    }""")
    submit.click()
    expect(form.get_by_role("alert")).to_contain_text("Не удалось сохранить данные Plink.")
    expect(status).to_be_empty()
    for field, value in zip((title, amount, category, date), ("Аренда", "1200", chosen, "2030-10-25")):
        expect(field).to_have_value(value)
    assert len(saved("obligations")) == 2
    submit.click()
    expect(status).to_have_text(SUCCESS)
    expect(form.get_by_role("alert")).to_have_count(0)
    for label in ("Доход", "Расход"):
        tabs.get_by_text(label, exact=True).click()
        amount.fill("100")
        category.select_option(index=1)
        submit.click()
        expect(status).to_have_text(label + " добавлен")
        expect(errors).to_have_count(0)
    page.reload()
    assert len(saved("obligations")) == 3
    assert len(saved("transactions")) == 2
    page.close()
    print(width, theme, "OK")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        for width in (1440, 360):
            for theme in ("light", "dark", "system"):
                check(browser, width, theme)
        browser.close()

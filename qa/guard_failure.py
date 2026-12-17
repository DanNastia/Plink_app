"""Verify that a mismatched guard cannot overwrite local data or clear a draft."""

import asyncio
import os
import fin01 as f


async def main():
    async with f.async_playwright() as pw:
        async with await pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"]) as browser:
            async with await browser.new_context(viewport={"width": 360, "height": 800}) as context:
                a, b = await f.setup(context)
                await f.draft(a, 100, "Черновик")
                original = await f.saved(b)
                await a.evaluate("""() => {
                  const get = Storage.prototype.getItem
                  window.writes = 0
                  const set = Storage.prototype.setItem
                  Storage.prototype.getItem = function(key) {
                    return key === 'plink.v1' ? null : get.call(this,key)
                  }
                  Storage.prototype.setItem = function(key,value) {
                    if (key === 'plink.v1') window.writes++
                    return set.call(this,key,value)
                  }
                }""")
                await f.button(a, "Добавить расход").click()
                await f.expect(a.get_by_role("alert")).to_contain_text("Бюджет не синхронизирован")
                assert await a.evaluate("window.writes") == 0
                assert await f.saved(b) == original
                await f.expect(f.active_form(a).get_by_label("Комментарий")).to_have_value(
                    "Черновик"
                )
                print(browser.version, "persistent mismatch PASS")


if __name__ == "__main__":
    asyncio.run(main())

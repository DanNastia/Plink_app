import asyncio, json, os, sys, traceback
from playwright.async_api import async_playwright, expect
import fin01 as f

TRACE = """() => {
  window.io = []
  for (const method of ['getItem','setItem']) {
    const orig = Storage.prototype[method]
    Storage.prototype[method] = function(...args) {
      const result = Reflect.apply(orig, this, args)
      if (args[0] === 'plink.v1') io.push([method, JSON.parse(args[1] ?? result)])
      return result
    }
  }
}"""
SNAP = """() => {
  const form = [...document.forms].find(f => f.offsetWidth)
  return {trace: [...(window.io ?? [])], data: JSON.parse(localStorage.getItem('plink.v1')),
    balance: document.querySelector('.summary dd').textContent.replace(/\\s/g,' '),
    selected: form?.querySelector('select')?.value,
    fields: form && [...form.querySelectorAll('input')].map(i=>i.value)}
}"""


async def snapshot(tabs):
    return await asyncio.gather(*(p.evaluate(SNAP) for p in tabs))


async def trial(browser, kind, n):
    record = dict(run=n, kind=kind)
    c, a, b = await f.setup(browser)
    tabs = a, b
    try:
        cat = kind == "category"
        for page, amount, comment in zip(tabs, [100, 50], ["А", "Б"]):
            await f.draft(page, 10 if cat else amount, "Кофе" if cat else comment)
            if cat:
                await page.locator("form:visible select").select_option("+new")
                await page.get_by_label("Название категории").fill("Кофе")
            else:
                await page.evaluate(
                    "window.addEventListener('storage', e=>e.stopImmediatePropagation(), true)"
                )
        record["initial"] = await snapshot(tabs)
        for page in tabs:
            await page.evaluate(TRACE)
        await f.hold_lock(a)
        actions = [f.button(p, "Добавить").click() if cat else f.submit(p) for p in tabs]
        await asyncio.gather(*actions, f.release_after_both_queued(a))
        record["queued"] = True
        if cat:
            for page in tabs:
                await expect(page.get_by_label("Название категории")).to_have_count(0)
        record["before"] = before = await snapshot(tabs)
        for page in tabs:
            await page.reload()
            await page.locator(".summary dd").first.wait_for()
        record["reload"] = after = await snapshot(tabs)
        writes = [[data for op, data in s["trace"] if op == "setItem"] for s in before]
        if cat:
            categories = before[0]["data"]["customCategories"]["expense"]
            assert len(categories) == 1 and categories[0][1] == "Кофе"
            for s in before + after:
                assert s["data"]["customCategories"]["expense"] == categories
            for s, initial in zip(before, record["initial"]):
                assert s["selected"] == categories[0][0]
                for op, data in s["trace"]:
                    if op == "setItem":
                        assert data["customCategories"]["expense"] == categories
                assert s["fields"] == ["10", initial["fields"][2], "Кофе"]
        else:
            assert all(len(w) == 1 for w in writes)
            confirmed = [w[0]["transactions"][-1] for w in writes]
            assert [e["amountKop"] for e in confirmed] == [10000, 5000]
            entries = record["initial"][0]["data"]["transactions"] + confirmed
            assert len({e["id"] for e in entries}) == 3
            for s in before + after:
                assert len(s["data"]["transactions"]) == 3 and all(
                    e in s["data"]["transactions"] for e in entries
                )
            assert all(s["balance"] == "850 ₽" for s in after)
        record["status"] = "PASS"
    except Exception:
        record.update(status="FAIL", error=traceback.format_exc())
    finally:
        await c.close()
    return record


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"])
        print(browser.version, flush=True)
        failed = 0
        with open(sys.argv[1], "x") as out:
            for n in range(1, int(os.getenv("PLINK_REPEATS", "24")) + 1):
                for kind in ["expense", "category"]:
                    result = await trial(browser, kind, n)
                    failed += result["status"] != "PASS"
                    print(json.dumps(result, ensure_ascii=False), file=out, flush=True)
                    print(kind, n, result["status"], result.get("error", ""), flush=True)
        await browser.close()
        assert failed == 0, failed


if __name__ == "__main__":
    asyncio.run(main())

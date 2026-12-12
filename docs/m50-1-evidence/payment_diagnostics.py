"""M-50.1: FIN-01 payment scenario with evidence captured before assertions."""
import asyncio
import json
import os
import sys
import traceback
from pathlib import Path

from playwright.async_api import async_playwright, expect
import fin01

INSTALL = """() => {
  const panel = document.querySelector('.plan').closest('section')
  const notice = panel.querySelector('[role=status]')
  window.paymentTrace = []
  const log = (event, details = {}) => paymentTrace.push({
    event, ms: performance.now(), notice: notice.textContent, ...details
  })
  document.addEventListener('click', event => {
    if (event.target.closest('button')?.textContent === 'Оплатить') {
      log('click', {trusted: event.isTrusted})
    }
  }, true)
  window.addEventListener('storage', event => {
    if (event.key === 'plink.v1') log('storage', {oldValue: event.oldValue, newValue: event.newValue})
  })
  new MutationObserver(() => log('notice')).observe(notice, {
    childList: true, subtree: true, characterData: true
  })
}"""

TRACE_IO = """() => {
  for (const method of ['getItem', 'setItem']) {
    const original = Storage.prototype[method]
    Storage.prototype[method] = function (...args) {
      const result = Reflect.apply(original, this, args)
      if (this === localStorage && args[0] === 'plink.v1') {
        paymentTrace.push({
          event: method, ms: performance.now(),
          raw: method === 'getItem' ? result : args[1],
          stack: new Error().stack
        })
      }
      return result
    }
  }
}"""


SNAPSHOT = """() => {
  const plan = document.querySelector('.plan')
  return {
    raw: localStorage.getItem('plink.v1'),
    balance: document.querySelector('.summary dd')?.textContent.replaceAll("\u00a0", " ").replaceAll("\u202f", " "),
    plan: plan?.querySelector('p')?.textContent ?? null,
    notice: plan?.nextElementSibling?.textContent ?? null,
    trace: window.paymentTrace ?? []
  }
}"""


async def collect(page):
    return await page.evaluate(SNAPSHOT)


async def original_wait(page):
    await expect(page.locator(".plan")).to_contain_text("Оплачено", timeout=3500)
    await expect(page.locator(".plan + small")).not_to_have_text("", timeout=3500)


async def trial(browser, number, width):
    context = await browser.new_context(viewport={"width": width, "height": 800})
    result = {"run": number, "width": width}
    try:
        a = await fin01.open_tab(context)
        await fin01.button(a, "Начать пользоваться").click()
        await fin01.draft(a, 1000, "Доход", income=True)
        await fin01.submit(a, income=True)
        await a.reload()
        b = await fin01.open_tab(context)
        tabs = (a, b)
        errors = [[], []]
        for page, page_errors in zip(tabs, errors):
            page.on("pageerror", lambda error, dest=page_errors: dest.append(str(error)))
            await expect(page.locator(".summary dd").first).to_have_text("1 000 ₽")
            await fin01.button(page, "Платежи").click()
        await a.get_by_text("Добавить платёж", exact=True).click()
        form = a.locator("details form:visible")
        await form.get_by_label("Название").fill("Жильё")
        await form.get_by_placeholder("0,00").fill("100")
        await form.locator("select").select_option("home")
        await form.get_by_label("Срок оплаты").fill("2026-12-10")
        await fin01.button(a, "Сохранить платёж").click()
        for page in tabs:
            await expect(fin01.button(page, "Оплатить")).to_be_visible()
            await page.evaluate(INSTALL)
            if os.getenv("PLINK_TRACE_IO"):
                await page.evaluate(TRACE_IO)
        result["initial"] = await asyncio.gather(*(collect(page) for page in tabs))
        await fin01.hold_lock(a)
        submissions = await asyncio.gather(
            *(fin01.button(page, "Оплатить").evaluate("el => el.click()", timeout=3500) for page in tabs),
            fin01.release_after_both_queued(a),
            return_exceptions=True,
        )
        result["submit"] = ["click returned" if item is None else str(item) for item in submissions[:2]]
        result["queued"] = submissions[2] is None
        if not result["queued"]:
            result["queue_error"] = repr(submissions[2])
            await a.evaluate("window.releaseTestLock()")
        waits = []
        for page in tabs:
            try:
                await original_wait(page)
                waits.append("PASS")
            except AssertionError as error:
                waits.append(str(error))
        result["waits"] = waits
        result["original_reads"] = await asyncio.gather(*(
            page.locator(".plan + small").inner_text(timeout=3500) for page in tabs
        ), return_exceptions=True)
        result["original_reads"] = [str(value) for value in result["original_reads"]]
        result["observed"] = await asyncio.gather(*(collect(page) for page in tabs))
        for page in tabs:
            await page.wait_for_function(
                "async () => { const s = await navigator.locks.query(); "
                "return ![...s.held, ...s.pending].some(lock => lock.name === 'plink.v1') }",
                timeout=3500,
            )
            await page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        result["settled"] = await asyncio.gather(*(collect(page) for page in tabs))
        result["reload"] = []
        for page in tabs:
            await page.reload()
            await page.locator(".summary dd").first.wait_for()
            await fin01.button(page, "Платежи").click()
            result["reload"].append(await collect(page))
        result["page_errors"] = errors

        initial = json.loads(result["initial"][0]["raw"])
        expected = {"Платёж оплачен.", "Этот платёж уже обработан."}
        assert result["queued"] and result["submit"] == ["click returned"] * 2
        assert all(not snapshot["notice"] for snapshot in result["initial"])
        assert [snapshot["raw"] for snapshot in result["initial"]] == [result["initial"][0]["raw"]] * 2
        assert [snapshot["balance"] for snapshot in result["initial"]] == ["1 000 ₽"] * 2
        assert len(initial["transactions"]) == len(initial["obligations"]) == 1
        assert initial["obligations"][0]["amountKop"] == 10000
        assert initial["obligations"][0]["paidTransactionId"] is None
        assert waits == ["PASS", "PASS"] and set(result["original_reads"]) == expected
        assert set(snapshot["notice"] for snapshot in result["settled"]) == expected
        assert not any(errors)

        final = result["settled"][0]["raw"]
        for snapshot in result["observed"] + result["settled"] + result["reload"]:
            assert snapshot["raw"] == final
            assert snapshot["balance"] == "900 ₽" and "Оплачено" in snapshot["plan"]
        for snapshot in result["settled"]:
            assert sum(event["event"] == "click" for event in snapshot["trace"]) == 1
        data = json.loads(final)
        assert len(data["transactions"]) == 2 and len(data["obligations"]) == 1
        income, expense = data["transactions"]
        assert income == initial["transactions"][0] and income["id"] != expense["id"]
        assert expense["type"] == "expense" and expense["amountKop"] == 10000
        assert data["obligations"][0] == {**initial["obligations"][0], "paidTransactionId": expense["id"]}
        assert not any(snapshot["notice"] for snapshot in result["reload"])
        result["status"] = "PASS"
    except Exception:
        result["status"] = "FAIL"
        result["error"] = traceback.format_exc()
    finally:
        await context.close()
    return result


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"])
        print("Chromium", browser.version, flush=True)
        with Path(sys.argv[1]).open("w") as evidence:
            for number in range(1, int(os.getenv("PLINK_REPEATS", "24")) + 1):
                result = await trial(browser, number, 360 if number <= 20 else 390)
                evidence.write(json.dumps(result, ensure_ascii=False) + "\n")
                evidence.flush()
                print(number, result["status"], result.get("original_reads"), result.get("error", ""), flush=True)
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())

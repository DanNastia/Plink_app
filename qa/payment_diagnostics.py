"""FIN-01 payment scenario with evidence captured before assertions."""
import asyncio
import json
import os
import sys
import traceback
from pathlib import Path

from playwright.async_api import async_playwright, expect
import fin01
from check_payment_ids import check_payment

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


async def trial(browser, number, width, hold_lock=fin01.hold_lock):
    result = {"run": number, "width": width}
    try:
        async with await browser.new_context(viewport={"width": width, "height": 800}) as context:
            tabs = a, b = await fin01.setup(context)
            errors = result["page_errors"] = [[], []]
            for page, page_errors in zip(tabs, errors):
                page.on("pageerror", lambda error, dest=page_errors: dest.append(str(error)))
            await fin01.prepare_payment(a, b)
            for page in tabs:
                await page.evaluate(INSTALL)
                await page.evaluate(TRACE_IO)
            result["initial"] = await asyncio.gather(*(collect(page) for page in tabs))
            await hold_lock(a)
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
                await fin01.navigate(page, "Операции")
                result["reload"].append(await collect(page))

            result["status"] = "PASS"
            check_payment(result)
    except Exception:
        result["status"] = "FAIL"
        result["error"] = traceback.format_exc()
    return result


async def main():
    async with async_playwright() as pw:
        async with await pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"]) as browser:
            print("Chromium", browser.version, flush=True)
            repeats = int(os.getenv("PLINK_REPEATS", "24"))
            if repeats < 1:
                raise ValueError("PLINK_REPEATS must be positive")
            failed = 0
            with Path(sys.argv[1]).open("x", encoding="utf-8") as evidence:
                for number in range(1, repeats + 1):
                    result = await trial(browser, number, 360 if number <= 20 else 390)
                    print(json.dumps(result, ensure_ascii=False), file=evidence, flush=True)
                    failed += result["status"] != "PASS"
                    print(number, result["status"], result.get("original_reads"),
                          result.get("error", ""), flush=True)
            if failed:
                raise SystemExit(f"{failed} failed payment trials")


if __name__ == "__main__":
    asyncio.run(main())

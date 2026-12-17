import asyncio
import json
import os
import traceback

import fin01
import payment_diagnostics as pay
import concurrent_forms as pair
from check_payment_ids import check_payment


async def stale(page):
    await fin01.hold_lock(page)
    for tab in page.context.pages:
        await tab.evaluate("""() => {
          const snap = localStorage.getItem('plink.v1')
          const request = navigator.locks.request.bind(navigator.locks)
          navigator.locks.request = (name, callback) => request(name, lock => {
            const get = Storage.prototype.getItem
            Storage.prototype.getItem = function(key) {
              if (key !== 'plink.v1') return get.call(this,key)
              Storage.prototype.getItem = get
              if (window.io) io.push(['simulatedRead', JSON.parse(snap)])
              else paymentTrace.push({event:'simulatedRead',raw:snap})
              return snap
            }
            return callback(lock)
          })
        }""")


async def run_trials(browser):
    failed = False
    for kind, trial, args in (
        ("payment", pay.trial, (1, 360)),
        ("expense", pair.trial, ("expense", 1)),
        ("category", pair.trial, ("category", 1)),
    ):
        result = {}
        try:
            result = await trial(browser, *args, hold_lock=stale)
            if result["status"] == "PASS":
                if kind == "payment":
                    check_payment(result)
                    traces = [[event["event"] for event in tab["trace"]] for tab in result["settled"]]
                else:
                    traces = [[op for op, _ in tab["trace"]] for tab in result["before"]]
                if len(traces) != 2 or not all("simulatedRead" in trace for trace in traces):
                    raise ValueError("Missing simulated stale read")
        except Exception:
            result.update(status="FAIL", error=traceback.format_exc())
        result["kind"] = kind
        print(json.dumps(result, ensure_ascii=False), flush=True)
        failed |= result["status"] != "PASS"
    return not failed


async def main():
    async with fin01.async_playwright() as pw:
        async with await pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"]) as browser:
            if not await run_trials(browser):
                raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())

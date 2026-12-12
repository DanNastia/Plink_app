import asyncio, json, os
import fin01
import payment_diagnostics as pay
import concurrent_forms as pair
from check_payment_ids import check_payment

original = fin01.hold_lock


async def stale(page):
    await original(page)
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


async def main():
    async with fin01.async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"])
        results = []
        for task in (
            pay.trial(browser, 1, 360),
            pair.trial(browser, "expense", 1),
            pair.trial(browser, "category", 1),
        ):
            result = await task
            results.append(result)
            print(json.dumps(result, ensure_ascii=False), flush=True)
        await browser.close()
        check_payment(results[0])
        assert all(r["status"] == "PASS" for r in results)


if __name__ == "__main__":
    fin01.hold_lock = stale
    asyncio.run(main())

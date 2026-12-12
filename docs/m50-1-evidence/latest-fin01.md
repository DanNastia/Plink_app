# Журналы неизменённого qa/fin01.py

## Запуск №1 · FAIL, categories

```text
Chromium 156.0.8078.79
AB [('Доход', 'e10f43f1-b8e4-410b-a7db-a8c3dd0fd7c2'), ('А', 'fc4effe4-8bec-4800-9641-8185f7805a0e'), ('Б', '5a0375f7-61fa-4498-bd1f-569d1fdfa899')]
BA [('Доход', '4f2b0f19-ebf2-4fc8-9135-780e84b06dac'), ('Б', 'fb94de70-8fe5-483c-a5dd-917bfaca3fe2'), ('А', '6ad4ea2e-b29b-446f-8fd7-34f0ee4ab961')]
parallel [('Доход', 'c4ccff61-3e3b-460f-918e-ccfa9d014bf8'), ('Б', '3511e87a-e5bb-4d1f-8b6d-f4a7538188d5'), ('А', '2767e63b-33bf-4393-a52c-6c694881118c')]
payment ['Этот платёж уже обработан.', 'Платёж оплачен.']
legacy, quota, offline PASS
reset PASS
Traceback (most recent call last):
  File "qa/fin01.py", line 229, in <module>
    asyncio.run(main())
  File "/opt/codex/runtimes/codex-primary-runtime/dependencies/python/lib/python3.12/asyncio/runners.py", line 195, in run
    return runner.run(main)
           ^^^^^^^^^^^^^^^^
  File "/opt/codex/runtimes/codex-primary-runtime/dependencies/python/lib/python3.12/asyncio/runners.py", line 118, in run
    return self._loop.run_until_complete(task)
           ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  File "/opt/codex/runtimes/codex-primary-runtime/dependencies/python/lib/python3.12/asyncio/base_events.py", line 691, in run_until_complete
    return future.result()
           ^^^^^^^^^^^^^^^
  File "qa/fin01.py", line 223, in main
    await categories(browser)
  File "qa/fin01.py", line 196, in categories
    await expect(page.locator("form:visible select")).to_have_value(custom[0][0])
  File "/opt/codex/runtimes/codex-primary-runtime/dependencies/python/lib/python3.12/site-packages/playwright/async_api/_generated.py", line 22529, in to_have_value
    await self._impl_obj.to_have_value(
  File "/opt/codex/runtimes/codex-primary-runtime/dependencies/python/lib/python3.12/site-packages/playwright/_impl/_assertions.py", line 568, in to_have_value
    await self._expect_impl(
  File "/opt/codex/runtimes/codex-primary-runtime/dependencies/python/lib/python3.12/site-packages/playwright/_impl/_assertions.py", line 128, in _expect_impl
    _record_soft_or_raise(
  File "/opt/codex/runtimes/codex-primary-runtime/dependencies/python/lib/python3.12/site-packages/playwright/_impl/_assertions.py", line 60, in _record_soft_or_raise
    raise error
AssertionError: Locator expected to have Value 'custom-d24ca9cd-9246-4b0b-b9cc-a3958b1b10e3'
Actual value: [пустая строка]
Call log:
  - Expect "to_have_value" with timeout 5000ms
  - waiting for locator("form:visible select")
    13 × locator resolved to <select required="" aria-describedby="_r_3_-category">…</select>
       - unexpected value ""

Aria snapshot:
- combobox "Категория":
  - option "Выберите категорию" [selected]
  - option "Продукты"
  - option "ЖКХ"
  - option "Транспорт"
  - option "Еда вне дома"
  - option "Бары и рестораны"
  - option "Подарки"
  - option "Здоровье"
  - option "Одежда"
  - option "Развлечения"
  - option "Образование"
  - option "Связь и подписки"
  - option "Бытовые покупки"
  - option "Прочее"
  - option "Кофе"
  - option "+ Своя категория…"
```

## Запуск №2 · FAIL, parallel

```text
Chromium 156.0.8078.79
AB [('Доход', 'dd5a229f-4f8a-4682-a996-52635dd5d1f9'), ('А', 'c8eda6b6-2b02-4a0a-b41e-59157c3c3aaf'), ('Б', '48b5e4fc-12e3-459c-a10c-4dc365104855')]
BA [('Доход', '550b9ef3-0f1c-4e52-a656-0ebb99f7997a'), ('Б', '9088a6f6-305f-454d-aa5b-9c132365bab0'), ('А', 'e41cc1f4-a7ae-4dcb-8fe9-72f2d0dc3a33')]
Traceback (most recent call last):
  File "qa/fin01.py", line 229, in <module>
    asyncio.run(main())
  File "/opt/codex/runtimes/codex-primary-runtime/dependencies/python/lib/python3.12/asyncio/runners.py", line 195, in run
    return runner.run(main)
           ^^^^^^^^^^^^^^^^
  File "/opt/codex/runtimes/codex-primary-runtime/dependencies/python/lib/python3.12/asyncio/runners.py", line 118, in run
    return self._loop.run_until_complete(task)
           ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  File "/opt/codex/runtimes/codex-primary-runtime/dependencies/python/lib/python3.12/asyncio/base_events.py", line 691, in run_until_complete
    return future.result()
           ^^^^^^^^^^^^^^^
  File "qa/fin01.py", line 219, in main
    await expenses(browser, order)
  File "qa/fin01.py", line 93, in expenses
    assert len(entries) == len(ids) == 3 and income_id in ids
           ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
AssertionError
```

## Запуск №3 · PASS

```text
Chromium 156.0.8078.79
AB [('Доход', '3cb3743c-d899-4554-b6ea-805896827853'), ('А', '2ab867f2-f2c7-4d87-8795-403f93e65976'), ('Б', '0b0b5c4b-65b9-40af-8a7f-7db21b4f000c')]
BA [('Доход', '2f6692fd-73c8-4bc3-bbf0-66538ce39e28'), ('Б', '773a382e-687f-45c3-9fb7-8f13c60cbb88'), ('А', 'b715a7f2-1230-4760-87f4-c8d3843a2124')]
parallel [('Доход', '5f3de730-a855-4b1a-b191-492c024de7e8'), ('Б', '3a61ab33-8c32-404b-8d2a-da1a50f51c9c'), ('А', '04caa3d3-25ae-44de-a6df-afc54047f124')]
payment ['Платёж оплачен.', 'Этот платёж уже обработан.']
legacy, quota, offline PASS
reset PASS
category PASS
no locks PASS
```

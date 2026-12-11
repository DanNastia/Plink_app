# Журналы неизменённого qa/fin01.py

## Запуск №1 · FAIL, parallel

```text
Chromium 156.0.8078.79
AB [('Доход', '3b1834b0-8870-4baa-9a21-6bff2002ae54'), ('А', 'bebe1708-aace-43ab-9573-3b3efcbe8916'), ('Б', 'c487beda-30a5-40ee-8d74-26ddca0f05ec')]
BA [('Доход', '8b83fa5b-8235-4527-9edc-a0792d05b0b2'), ('Б', 'a7891734-aac7-4e70-b67e-4440104d959f'), ('А', '1c85b698-5405-43ae-90a1-23c585b4625a')]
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

## Запуск №2 · FAIL, payments

```text
Chromium 156.0.8078.79
AB [('Доход', 'b21bea10-fffd-4ff8-b1f3-9a9a46c38680'), ('А', 'c1f23f0e-a8d5-48f3-983e-1d874dbe94a0'), ('Б', '122e7c24-4185-4db8-972f-c32c0b5ad76f')]
BA [('Доход', '53526771-6b0d-4679-8fa9-15e63d306e3e'), ('Б', 'bcb6df82-674b-47ec-ac18-4c876d207022'), ('А', '64132a05-da97-4fb7-af2d-13b724cda086')]
parallel [('Доход', '367539df-212a-4516-ac31-9e4612750dc8'), ('Б', 'af15eb55-a19b-413a-a006-a3855a09eb21'), ('А', '2acd3e01-cd04-447e-9c3d-427657a9a3f1')]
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
  File "qa/fin01.py", line 220, in main
    await payments(browser)
  File "qa/fin01.py", line 127, in payments
    assert set(messages) == {"Платёж оплачен.", "Этот платёж уже обработан."}
           ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
AssertionError
```

## Запуск №3 · PASS

```text
Chromium 156.0.8078.79
AB [('Доход', '1f39a1ac-5aa0-464c-8356-d995e95d46bd'), ('А', 'c846099e-e887-4c69-b8c0-8020cdcc6cc2'), ('Б', '63d4b33a-314f-4f94-8eaf-62c34f159583')]
BA [('Доход', 'ac70d7a0-da39-407c-9d27-dcbcaf4938b9'), ('Б', '229cf7a3-5db2-464d-ae0f-c3813cce01f8'), ('А', '9e9a0fe5-df96-45cd-a6f0-e4364500fd4f')]
parallel [('Доход', '332e2f0f-d263-4921-8ba5-5a1dc28d5651'), ('Б', '2e70f023-c95a-4295-8ffd-5f84d7f3e822'), ('А', 'd8e7753b-2c01-4be0-afca-a69295ebea1a')]
payment ['Платёж оплачен.', 'Этот платёж уже обработан.']
legacy, quota, offline PASS
reset PASS
category PASS
no locks PASS
```

## Запуск №4 · PASS

```text
Chromium 156.0.8078.79
AB [('Доход', 'a8f097e6-8954-4550-9444-d6195c330d25'), ('А', '65f5bf33-07bb-4461-b15f-e85e99807a1a'), ('Б', 'd32217a9-8ce8-49a7-9050-602400e8fd53')]
BA [('Доход', '33e98c5b-b295-461c-8105-d47470702d6d'), ('Б', 'f06fe0ab-500b-4468-93b1-bb3216a7cbb6'), ('А', '11b34c27-a2ae-425e-bfed-0fc5486b9d11')]
parallel [('Доход', '0ba16365-5666-4558-aa64-fec396a610ce'), ('Б', '544f852f-76ec-4fdc-ab9f-456974264c27'), ('А', '69e52a4f-269b-4305-88c1-e0ed4460b929')]
payment ['Платёж оплачен.', 'Этот платёж уже обработан.']
legacy, quota, offline PASS
reset PASS
category PASS
no locks PASS
```

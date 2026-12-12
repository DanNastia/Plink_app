# Журналы неизменённого qa/fin01.py

## Запуск №1 · PASS

```text
Chromium 156.0.8078.79
AB [('Доход', '9bfa9870-5cab-42e2-b4e8-53980cb61391'), ('А', 'bd3ad612-491c-4187-820e-fdfc6d51c401'), ('Б', '65f983a7-ba35-43e7-8d65-4d1c8576bc1e')]
BA [('Доход', 'fb218312-06b7-4ad7-a508-f36d30ef7fd1'), ('Б', '8669b040-0d86-4ed6-97e3-01da28a13501'), ('А', '5006548a-c87e-4754-aa4f-072fa67b6ff1')]
parallel [('Доход', '05990038-f367-4526-a3cf-4af653c75df5'), ('Б', '671b43c6-c309-4818-b787-2a2a942e0c59'), ('А', '208cf20c-3fbd-4d6a-876a-fd23402255b3')]
payment ['Этот платёж уже обработан.', 'Платёж оплачен.']
legacy, quota, offline PASS
reset PASS
category PASS
no locks PASS
```

## Запуск №2 · FAIL, parallel

```text
Chromium 156.0.8078.79
AB [('Доход', 'be9ff288-1412-4026-8b19-67eb404ba567'), ('А', 'c0e263a9-1a53-4c3c-9e61-cda6b0b933de'), ('Б', '29953506-8093-4078-ba95-9aa99aff1d1d')]
BA [('Доход', 'f83eb761-211b-4188-a1e2-f791b644ec94'), ('Б', '0402718a-67f9-4f9e-93b8-fcdfc6c3456c'), ('А', '506bd140-88c8-4966-a914-45a19a54b774')]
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
AB [('Доход', '334422b3-5428-4411-a85e-64ebe29a28bc'), ('А', '3bd177fb-35e0-4245-9d46-feec380aee06'), ('Б', 'cdca5b0e-9992-4b02-879b-ffb7d0872084')]
BA [('Доход', '9afe1073-4884-4455-bb1c-795935976aa1'), ('Б', 'd78f9e3c-aa25-47e9-9998-05e3624d3ade'), ('А', '91305ea6-1eb3-4ae6-b8e6-17b00ee3f034')]
parallel [('Доход', 'b61ec84a-d808-4cc6-92f3-70c1091adb6c'), ('Б', '4bc7f8d6-44fb-433a-8b12-c556e63a1a8b'), ('А', 'fb439f1d-ee71-462c-9a03-0c59be82a142')]
payment ['Платёж оплачен.', 'Этот платёж уже обработан.']
legacy, quota, offline PASS
reset PASS
category PASS
no locks PASS
```

## Запуск №4 · FAIL, parallel

```text
Chromium 156.0.8078.79
AB [('Доход', 'e97bae80-32c9-4012-8672-d9ecd7ece761'), ('А', '4f3662e9-ed0a-49d3-a495-42df19dbfc88'), ('Б', '96b68fa4-e0ae-43c4-a9d6-eecba550a665')]
BA [('Доход', 'c81be83c-2d65-4ad4-ad10-8b75697a0df2'), ('Б', 'e82473aa-5087-425a-8173-1857d77a40e3'), ('А', '1a2f6619-6a43-4259-8349-63a6f2ba9de5')]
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

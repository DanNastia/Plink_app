# Контракт интерфейса и финансового ядра Plink

App импортирует разбор сумм и баланс из [finance.js](../app/src/finance.js), бюджет и прогноз из [budget-rules.js](../app/src/budget-rules.js), строки диаграммы из [budgetView.js](../app/src/components/budgetView.js).

## Типы на границе модулей

- Деньги — number, безопасное целое в копейках. Ввод пользователя — строка в рублях. Календарная дата — строка YYYY-MM-DD, today — местный день, переданный App.
- Transaction — объект с полями id, categoryId, date, comment (строки), type ('income' или 'expense') и amountKop (положительные копейки).
- Obligation — id, title, categoryId, dueDate (строки), amountKop (положительные копейки), paidTransactionId (строка или null). App передаёт явный null для неоплаченного плана. При загрузке storage.js проверяет ссылки и структуру до расчётов.
- BudgetInput — объект {balanceKop: number, obligations: Obligation[], today: string, nextIncomeDate: string | null}. Баланс может быть отрицательным.
- Budget при status='available' содержит days, reserveKop, freeKop, deficitKop, dailyLimitKop. В резерв входят неоплаченные планы со сроком строго раньше поступления, в том числе просроченные. Лимит округляется вниз до копейки. Если дата отсутствует, наступила или прошла, результат равен {status:'unavailable'}. Баланс, журнал и планы остаются доступны.

## Вызовы и ошибки

Во всех строках вызов выполняет App или переданный им обработчик. Дочерний компонент получает результат через props. Имена первых шести функций и их результаты соответствуют указанным исходникам.

| Функция | Входные аргументы | Возвращаемое значение | Ошибки и ограничения | Потребитель |
|---|---|---|---|---|
| parseAmountKop | input: string, например «12,34» | number, например 1234 | TypeError при неверном формате, знаке или лишних дробных цифрах. RangeError при нуле или выходе за безопасный диапазон | TransactionForm, Obligations, PurchaseForecast через обработчики App |
| sumIncomeKop | transactions: Transaction[] | number, сумма доходов, для пустого массива 0 | TypeError при неизвестном type. RangeError при некорректной сумме дохода или переполнении его итога | App косвенно через calculateBalanceKop для BudgetSummary |
| sumExpenseKop | transactions: Transaction[] | number, сумма расходов, для пустого массива 0 | TypeError при неизвестном type. RangeError при некорректной сумме расхода или переполнении его итога | App через calculateBalanceKop для BudgetSummary и через expenseRows для ExpenseChart |
| calculateBalanceKop | transactions: Transaction[] | number, остаток со знаком, для пустого массива 0 | Передаёт ошибки двух функций суммирования | App для BudgetSummary и входа бюджета |
| calculateBudget | input: BudgetInput | Budget | TypeError при неверном формате проверяемой даты, RangeError при несуществующей дате, недопустимой сумме или переполнении. Отсутствие будущего периода выражено статусом | BudgetSummary, PurchaseForecast через App |
| forecastPurchase | input: BudgetInput, purchaseKop: number > 0 | При доступном периоде {status:'available', before: Budget, after: Budget}, иначе {status:'unavailable'} | При доступном периоде проверяет цену и переполнение. Прогноз не записывает расход | PurchaseForecast через App |
| expenseRows | transactions, categories.expense, today | Массив {title, amountKop, percent} в порядке справочника. Доля от расходов за календарный месяц today в шкале 0–100. При отсутствии расходов возвращает [] | Получает валидированные операции и справочник пар [id, название] | ExpenseChart через App |

При проверке формы App передаёт исходную строку в parseAmountKop один раз. Ошибка возвращается форме для показа рядом с полем, черновик сохраняется. Для прогноза App передаёт полученные копейки и текущий BudgetInput в forecastPurchase. Форма получает before и after либо признак недоступности. Для сохранения операции App проверяет кандидат нового состояния, включая допустимость итогов, записывает его через storage.js и только после успеха обновляет экран. При ошибке чтения сохраняет исходную запись и блокирует перезапись.

## Состояние и props

| Где находятся данные | Содержимое и передача |
|---|---|
| Сохраняемое состояние App | Только transactions, obligations, nextIncomeDate в plink.v1. При оплате App связывает ровно один расход с планом и записывает оба изменения вместе. Повторная команда по уже оплаченному id ничего не добавляет |
| Состояние текущего сеанса | App отслеживает today, активный раздел, тип операции и ошибку чтения. Ошибку записи обработчик возвращает форме. В полночь и при возврате фокуса обновляет today. В формах локально живут ввод, выбранная категория, черновик даты или цены и состояние открытия |
| Вычисляемые при показе | Баланс, бюджет, сравнение покупки и строки диаграммы. App получает их из ядра. React отвечает за формат рублей, подписи и доступность действий |
| Props сводки и форм | BudgetSummary получает баланс, Budget, дату, onSaveDate и onStartOperation. TransactionForm получает type, onTypeChange, today, категории и onAddTransaction. Obligations получает планы, операции для даты оплаты, today, дату поступления, категории и onAdd/onPay/onCancel |
| Props прогноза, диаграммы и журнала | PurchaseForecast получает статус периода и onForecast(rawPrice: string); обработчик возвращает результат прогноза или выбрасывает ошибку, которую показывает форма. ExpenseChart получает месяц и подписанные строки агрегата. TransactionList получает операции и справочник, а на главной также limit=3 и onHistory |

## Контрольный пример

Контрольный пример для проверки расчётов.

```json
{
  "today": "2026-05-10",
  "nextIncomeDate": "2026-05-13",
  "transactions": [
    {"id":"t1","type":"income","date":"2026-05-10","categoryId":"stipend","amountKop":100000,"comment":""},
    {"id":"t2","type":"expense","date":"2026-05-10","categoryId":"food","amountKop":10000,"comment":""}
  ],
  "obligations": [
    {"id":"p1","title":"ЖКХ","categoryId":"home","dueDate":"2026-05-12","amountKop":30000,"paidTransactionId":null}
  ]
}
```

Демонстрационные подписи категорий: stipend — «Стипендия», food — «Продукты», home — «ЖКХ». Для сводки передать balanceKop=90000 и before из примера ниже. В диаграмме одна строка «Продукты», 10000 копеек, 100%. При вводе «150,00» ожидаемый ответ обработчика:

```json
{
  "status":"available",
  "before":{"status":"available","days":3,"reserveKop":30000,"freeKop":60000,"deficitKop":0,"dailyLimitKop":20000},
  "after":{"status":"available","days":3,"reserveKop":30000,"freeKop":45000,"deficitKop":0,"dailyLimitKop":15000}
}
```

Другие состояния для вёрстки: при пустых массивах и nextIncomeDate=null баланс 0, бюджет {status:'unavailable'}, строки диаграммы пусты. При вводе «1,234» показать ошибку поля и убрать прежний прогноз. При открытии того же набора 13 мая показать сохранённый баланс 900 ₽ и предложение обновить дату. Оплата p1 целиком переводит баланс в 60000, резерв в 0, лимит остаётся 20000. После перезагрузки ссылка плана ведёт к той же расходной операции.

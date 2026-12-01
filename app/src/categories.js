export const categories = {
  income: [
    ['stipend', 'Стипендия'],
    ['opening', 'Начальный остаток'],
    ['salary', 'Зарплата и подработка'],
    ['family', 'Помощь от семьи'],
    ['income_gifts', 'Подарки'],
    ['other_income', 'Прочие доходы'],
  ],
  expense: [
    ['food', 'Продукты'],
    ['home', 'ЖКХ'],
    ['transport', 'Транспорт'],
    ['eating_out', 'Еда вне дома'],
    ['restaurants', 'Бары и рестораны'],
    ['gifts', 'Подарки'],
    ['health', 'Здоровье'],
    ['clothing', 'Одежда'],
    ['entertainment', 'Развлечения'],
    ['education', 'Образование'],
    ['subscriptions', 'Связь и подписки'],
    ['household', 'Бытовые покупки'],
    ['other', 'Прочее'],
  ],
}

export function categoryNameKey(name) {
  return name.trim().toLocaleLowerCase('ru-RU')
}

export function resolveCategories(base, custom) {
  if (custom === undefined) return base
  const result = {}
  for (const type of ['income', 'expense']) {
    if (!Array.isArray(custom?.[type])) throw new TypeError('Некорректный список пользовательских категорий.')
    const ids = new Set(base[type].map(([id]) => id))
    const names = new Set(base[type].map(([, name]) => categoryNameKey(name)))
    for (const entry of custom[type]) {
      if (!Array.isArray(entry) || entry.length !== 2) throw new TypeError('Некорректная запись категории.')
      const [id, name] = entry
      if (typeof id !== 'string' || !id.startsWith('custom-') || ids.has(id)) {
        throw new TypeError('Некорректный идентификатор пользовательской категории.')
      }
      if (typeof name !== 'string' || !name || name !== name.trim() || names.has(categoryNameKey(name))) {
        throw new TypeError('Некорректное или повторяющееся название категории.')
      }
      ids.add(id)
      names.add(categoryNameKey(name))
    }
    result[type] = [...base[type], ...custom[type]]
  }
  return result
}

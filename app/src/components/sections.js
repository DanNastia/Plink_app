export const sections = [
  {
    id: 'home', label: 'Главная', path: 'M3 11 12 3l9 8 M5 10v11h5v-7h4v7h5V10',
    views: [{ id: 'home', label: 'Главная' }],
  },
  {
    id: 'operations', label: 'Операции', path: 'M12 4v16 M4 12h16',
    views: [{ id: 'operation', label: 'Доходы и расходы' }, { id: 'plans', label: 'Платежи' }],
  },
  {
    id: 'analytics', label: 'Аналитика', path: 'M11 3a9 9 0 1 0 10 10H11Z M14 2v8h8a9 9 0 0 0-8-8Z',
    views: [{ id: 'stats', label: 'Статистика' }, { id: 'history', label: 'История' }],
  },
]

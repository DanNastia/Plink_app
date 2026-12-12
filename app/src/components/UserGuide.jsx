import CoinMascot from './CoinMascot'
import { useRef } from 'react'

export default function UserGuide() {
  const dialog = useRef(null)
  const trigger = useRef(null)
  const title = useRef(null)
  const done = useRef(null)

  function open() {
    dialog.current.showModal()
    title.current.focus()
    dialog.current.scrollTop = 0
  }

  return <>
    <button className="secondary guide-trigger" type="button" ref={trigger}
      aria-haspopup="dialog" onClick={open}>Инструкция</button>
    <dialog className="user-guide" ref={dialog} aria-labelledby="guide-title"
      onClose={() => trigger.current.focus()}
      onKeyDown={event => {
        if (event.key === 'Tab') {
          event.preventDefault()
          done.current.focus()
        }
      }}>
      <h2 id="guide-title" ref={title} tabIndex={-1} className="mascot-note"><CoinMascot mood="running" animated />Как пользоваться Plink</h2>
      <ol>
        <li><strong>Укажи дату поступления.</strong> На «Главной» найди «До поступления» и нажми «Изменить». Выбери будущую дату и нажми «Применить дату». Plink распределит свободные деньги по дням до поступления.</li>
        <li><strong>Запиши операцию.</strong> Открой «Операции». Выбери «Доход», если деньги пришли, или «Расход», если потратил деньги. Введи сумму, выбери категорию и нажми «Добавить доход» или «Добавить расход».</li>
        <li><strong>Учти обязательные платежи.</strong> Если предстоит, например, оплата интернета, открой «Операции» → «Платёж». Укажи название, сумму, категорию и срок оплаты. Нажми «Сохранить платёж». Если срок раньше следующего поступления, сумма появится на «Главной» в строке «В резерве».</li>
        <li><strong>Посмотри дневной бюджет.</strong> Вернись на «Главную». В карточке «Можно потратить сегодня» указан дневной лимит с учётом резерва.</li>
        <li><strong>Посмотри, куда ушли деньги.</strong> Открой «Аналитику». Кольцевая диаграмма показывает расходы текущего месяца. Выбери категорию, чтобы увидеть её сумму и долю. Ниже диаграммы находится «История операций» за всё время. На широком экране история расположена справа.</li>
      </ol>
      <h3>Хотите проверить покупку?</h3>
      <p>На «Главной» нажми «Проверить покупку». Введи сумму в поле «Стоимость покупки, ₽» и сравни дневной бюджет «Сейчас» и «После покупки». Баланс останется прежним.</p>
      <button ref={done} type="button" onClick={() => dialog.current.close()}>Понятно</button>
    </dialog>
  </>
}

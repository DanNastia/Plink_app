export default function WelcomeScreen({ onStart }) {
  return <main className="welcome">
    <section aria-labelledby="welcome-title">
      <span className="brand" aria-hidden="true">plink<span>.</span></span>
      <h1 id="welcome-title">Добро пожаловать в Plink!</h1>
      <p>Plink помогает понять, сколько можно тратить каждый день, чтобы денег хватило до следующего поступления. Приложение учитывает твой баланс и заранее оставляет деньги на обязательные платежи.</p>
      <h2>С чего начать</h2>
      <p>Добавь первый доход и укажи дату следующего поступления. Если до этой даты нужно, например, оплатить интернет или квартиру, добавь эти платежи — Plink учтёт их в дневном бюджете.</p>
      <button type="button" onClick={onStart}>Начать пользоваться</button>
    </section>
  </main>
}

import CoinMascot from './CoinMascot'

export default function WelcomeScreen({ onStart }) {
  return <main className="welcome">
    <section aria-labelledby="welcome-title">
      <div className="welcome-mark" aria-hidden="true">
        <span className="brand">plink<span>.</span></span>
        <CoinMascot mood="running" size={140} animated />
      </div>
      <h1 id="welcome-title">Plink — «не дай своей монетке убежать».</h1>
      <p>Посмотри, сколько можно потратить сегодня, чтобы денег хватило до следующего поступления.</p>
      <h2>С чего начать</h2>
      <p>Добавь первый доход и укажи дату следующего поступления. Внеси предстоящие платежи — Plink оставит на них деньги при расчёте дневного лимита.</p>
      <button type="button" onClick={onStart}>Начать пользоваться</button>
    </section>
  </main>
}

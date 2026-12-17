import UserGuide from './UserGuide'
import { useEffect, useRef, useState } from 'react'

function standalone() {
  return matchMedia('(display-mode: standalone)').matches || Boolean(navigator.standalone)
}

function installGuide() {
  if (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'В Safari нажмите «Поделиться» → «На экран Домой» → «Добавить».'
  }
  return 'В меню браузера выберите «Установить приложение» или «Добавить на главный экран». Если такого пункта нет, продолжайте работу в браузере.'
}

export default function PwaGuide() {
  const promptEvent = useRef(null)
  const [installed, setInstalled] = useState(standalone)
  const [guide, setGuide] = useState(false)
  const [offlineReady, setOfflineReady] = useState(false)
  const [waiting, setWaiting] = useState(null)
  const [dismissed, setDismissed] = useState(null)
  const [instructions, setInstructions] = useState(false)

  useEffect(() => {
    const listeners = new AbortController()
    const options = { signal: listeners.signal }
    window.addEventListener('beforeinstallprompt', event => {
      event.preventDefault()
      promptEvent.current = event
    }, options)
    window.addEventListener('appinstalled', () => {
      promptEvent.current = null
      setInstalled(true)
      setGuide(false)
    }, options)
    matchMedia('(display-mode: standalone)').addEventListener('change', () => setInstalled(standalone()), options)

    const workers = navigator.serviceWorker
    if (workers) {
      workers.ready.then(registration => {
        if (listeners.signal.aborted) return
        const watched = new WeakSet()
        function inspect() {
          setOfflineReady(registration.active?.state === 'activated')
          setWaiting(workers.controller ? registration.waiting : null)
          for (const worker of [registration.active, registration.installing, registration.waiting]) {
            if (worker && !watched.has(worker)) {
              watched.add(worker)
              worker.addEventListener('statechange', inspect, options)
            }
          }
        }
        registration.addEventListener('updatefound', inspect, options)
        workers.addEventListener('controllerchange', inspect, options)
        inspect()
      }).catch(() => { /* Онлайн-режим доступен без регистрации. */ })
    }
    return () => listeners.abort()
  }, [])

  async function install() {
    const event = promptEvent.current
    promptEvent.current = null
    if (!event) {
      setGuide(true)
      return
    }
    try {
      await event.prompt()
      await event.userChoice
    } catch {
      setGuide(true)
    }
  }

  return <>
    <UserGuide>
      <div className="install-info">
        <h3>Установка приложения</h3>
        <p>Операции хранятся в этом браузере на этом устройстве.</p>
        <small>{offlineReady ? 'Plink готов к работе без сети.' : 'Для первого автономного запуска откройте Plink с интернетом.'}</small>
        {!installed && <button type="button" onClick={install}>Установить Plink</button>}
        {!installed && guide && <div><p>{installGuide()}</p><button className="secondary" onClick={() => setGuide(false)}>Закрыть подсказку</button></div>}
      </div>
    </UserGuide>
    {waiting && dismissed !== waiting && <div className="update-notice">
      <strong role="status">Доступно обновление</strong>
      {instructions && <p role="status">Завершите ввод и сохраните операции в каждом открытом окне. Закройте все вкладки и окна Plink, затем откройте приложение снова.</p>}
      <div className="actions"><button onClick={() => setInstructions(true)}>Обновить</button>
        <button className="secondary" onClick={() => { setDismissed(waiting); setInstructions(false) }}>Позже</button></div>
    </div>}
  </>
}

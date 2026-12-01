import { useLayoutEffect, useState } from 'react'

const modes = new Set(['light', 'dark', 'system'])

function readMode() {
  try {
    const saved = localStorage.getItem('plink.theme')
    return modes.has(saved) ? saved : 'system'
  } catch {
    return 'system'
  }
}

export default function ThemeSwitcher() {
  const [mode, setMode] = useState(readMode)
  const [notice, setNotice] = useState('')

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = mode
    function updateBrowserColor() {
      const color = getComputedStyle(document.documentElement).backgroundColor
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
    }
    updateBrowserColor()
    if (mode === 'system') {
      const scheme = matchMedia('(prefers-color-scheme: dark)')
      scheme.addEventListener('change', updateBrowserColor)
      return () => scheme.removeEventListener('change', updateBrowserColor)
    }
  }, [mode])

  function choose(event) {
    const value = event.target.value
    setMode(value)
    try {
      localStorage.setItem('plink.theme', value)
      setNotice('')
    } catch {
      setNotice('Выбор темы действует до закрытия страницы.')
    }
  }

  return <div className="theme-switcher">
    <label>Тема
      <select value={mode} onChange={choose}>
        <option value="system">Системная</option>
        <option value="light">Светлая</option>
        <option value="dark">Тёмная</option>
      </select>
    </label>
    <small role="status">{notice}</small>
  </div>
}

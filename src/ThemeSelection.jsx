import { useEffect, useState } from 'react'
import { Sun, Moon, Zap, ArrowRight, Check } from 'lucide-react'
import './ThemeSelection.css'

const themes = [
  {
    id: 'light',
    name: 'Light',
    description: 'Clean, bright and easy to read.',
    icon: Sun,
  },
  {
    id: 'dark',
    name: 'Dark',
    description: 'Deep navy with modern blue accents.',
    icon: Moon,
  },
  {
    id: 'street',
    name: 'Street',
    description: 'Bold black surfaces with yellow accents.',
    icon: Zap,
  },
]

export default function ThemeSelection({ onContinue, onSignIn }) {
  const [selectedTheme, setSelectedTheme] = useState(() => {
    const saved = localStorage.getItem('skillbiz_theme')
    return themes.some((theme) => theme.id === saved) ? saved : 'dark'
  })

  useEffect(() => {
    localStorage.setItem('skillbiz_theme', selectedTheme)
    document.documentElement.dataset.theme = selectedTheme
    document.documentElement.style.colorScheme =
      selectedTheme === 'light' ? 'light' : 'dark'
  }, [selectedTheme])

  function handleContinue() {
    onContinue?.(selectedTheme)
  }

  return (
    <main className={`theme-selection theme-selection--${selectedTheme}`}>
      <div className="theme-selection__content">
        <div className="theme-selection__brand">
          <span className="theme-selection__brand-mark">S</span>
          <span>SkillBiz AI</span>
        </div>

        <div className="theme-selection__intro">
          <span className="theme-selection__eyebrow">
            MAKE IT YOURS
          </span>

          <h1>Choose your experience.</h1>

          <p>
            Select the look that feels right for your business.
            You can change it later in Settings.
          </p>
        </div>

        <div className="theme-selection__options">
          {themes.map((theme) => {
            const Icon = theme.icon
            const isSelected = selectedTheme === theme.id

            return (
              <button
                key={theme.id}
                type="button"
                className={`theme-option ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setSelectedTheme(theme.id)}
                aria-pressed={isSelected}
              >
                <div className={`theme-option__preview theme-option__preview--${theme.id}`}>
                  <div className="theme-option__preview-top">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="theme-option__preview-body">
                    <span className="theme-option__preview-line" />
                    <span className="theme-option__preview-line short" />
                    <span className="theme-option__preview-card" />
                  </div>
                </div>

                <div className="theme-option__details">
                  <div className="theme-option__icon">
                    <Icon size={19} />
                  </div>

                  <div className="theme-option__copy">
                    <strong>{theme.name}</strong>
                    <span>{theme.description}</span>
                  </div>

                  <span className="theme-option__check">
                    {isSelected && <Check size={17} />}
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          className="theme-selection__continue"
          onClick={handleContinue}
        >
          Continue
          <ArrowRight size={18} />
        </button>

        <p className="theme-selection__footer">
          YOUR BUSINESS. YOUR STYLE. YOUR GROWTH.
        </p>
        <p className="entry-signin">
          Already have an account?{' '}
          <button type="button" onClick={onSignIn}>Sign in</button>
        </p>
      </div>
    </main>
  )
}

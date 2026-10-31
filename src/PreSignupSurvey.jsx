import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ShieldCheck,
  Sparkles
} from 'lucide-react'
import { savePreSignupSurvey } from './lib/preSignupSurvey'
import './PreSignupSurvey.css'

const questions = [
  {
    title: 'What best describes your work?',
    description: 'Choose the option that comes closest to what you do.',
    options: [
      'I run a small business',
      'I work independently or offer services',
      "I'm learning a trade or just getting started"
    ],
    field: 'business'
  },
  {
    title: 'Tell us a little more.',
    description: 'These details are optional and help us understand your work.',
    field: 'details'
  },
  {
    title: 'How experienced are you?',
    description: 'There is no wrong answer. Choose what fits best.',
    options: [
      'Just starting (under 1 year)',
      'Growing (1–5 years)',
      'Experienced (over 5 years)'
    ],
    field: 'experience'
  },
  {
    title: 'What is your biggest challenge?',
    description: 'Choose the one thing you would most like help with.',
    options: [
      'Getting more customers',
      'Managing money and records',
      'Organising my daily work'
    ],
    field: 'challenge'
  },
  {
    title: 'What would you like SkillBiz to help you achieve?',
    description: 'Pick the outcome that matters most right now.',
    options: [
      'Grow my business and reach more customers',
      'Manage my work and finances better',
      'Build my professional profile and reputation'
    ],
    field: 'goal'
  },
  {
    title: 'How did you hear about SkillBiz?',
    description: 'This helps us understand how people discover SkillBiz.',
    options: [
      'Social media',
      'A friend or colleague',
      'Online search'
    ],
    field: 'source'
  }
]

const otherLabel = 'Other — write my own answer'

export default function PreSignupSurvey({
  onContinue,
  onBack,
  onSignIn
}) {
  const [step, setStep] = useState(0)
  const [businessType, setBusinessType] = useState('')
  const [businessOther, setBusinessOther] = useState('')
  const [workType, setWorkType] = useState('')
  const [city, setCity] = useState('')
  const [experience, setExperience] = useState('')
  const [experienceOther, setExperienceOther] = useState('')
  const [challenge, setChallenge] = useState('')
  const [challengeOther, setChallengeOther] = useState('')
  const [goal, setGoal] = useState('')
  const [goalOther, setGoalOther] = useState('')
  const [source, setSource] = useState('')
  const [sourceOther, setSourceOther] = useState('')
  const [consent, setConsent] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const progress = Math.round(15 + (step / questions.length) * 85)
  const currentQuestion = questions[step]

  function getAnswer(value, custom) {
    return value === otherLabel ? custom.trim() : value
  }

  function getCurrentAnswer() {
    switch (currentQuestion.field) {
      case 'business':
        return getAnswer(businessType, businessOther)
      case 'experience':
        return getAnswer(experience, experienceOther)
      case 'challenge':
        return getAnswer(challenge, challengeOther)
      case 'goal':
        return getAnswer(goal, goalOther)
      case 'source':
        return getAnswer(source, sourceOther)
      default:
        return true
    }
  }

  function handleNext() {
    setError('')

    if (step !== 1 && !getCurrentAnswer()) {
      setError(
        currentQuestion.field === 'business'
          ? 'Please choose the type of work you do.'
          : 'Please choose an answer or enter your own.'
      )
      return
    }

    if (step < questions.length - 1) {
      setStep(current => current + 1)
    } else {
      handleSubmit()
    }
  }

  function handlePrevious() {
    setError('')
    if (step > 0) setStep(current => current - 1)
  }

  function buildSurvey() {
    const answers = {
      business_type: getAnswer(businessType, businessOther),
      work_type: workType.trim() || null,
      location_city: city.trim() || null,
      experience_level: getAnswer(experience, experienceOther) || null,
      challenges: [getAnswer(challenge, challengeOther)],
      goals: [getAnswer(goal, goalOther)],
      discovery_source: getAnswer(source, sourceOther) || null
    }

    return {
      ...answers,
      consent_given: true,
      answers
    }
  }

  async function handleSubmit() {
    setError('')

    if (!source) {
      setError('Please choose how you heard about SkillBiz.')
      return
    }

    if (source === otherLabel && !sourceOther.trim()) {
      setError('Please enter your own answer.')
      return
    }

    if (!consent) {
      onContinue?.({ surveySaved: false })
      return
    }

    setSaving(true)

    try {
      await savePreSignupSurvey(buildSurvey())
      onContinue?.({ surveySaved: true })
    } catch (err) {
      console.error('Survey submission failed:', {
        message: err?.message,
        code: err?.code,
        details: err?.details,
        hint: err?.hint,
        error: err
      })
      setError(
        import.meta.env.DEV && err?.message
          ? `Survey save error: ${err.message}`
          : 'We could not save your survey. You can try again or continue without saving.'
      )
    } finally {
      setSaving(false)
    }
  }

  function renderOptions(value, setter, custom, setCustom, recommended) {
    return (
      <div className="presurvey-options">
        {currentQuestion.options.map((option, index) => (
          <button
            type="button"
            key={option}
            className={`presurvey-option ${value === option ? 'selected' : ''}`}
            onClick={() => {
              setter(option)
              setError('')
            }}
          >
            <span>{option}</span>
            {recommended && index === 0 && (
              <small className="presurvey-recommended">Suggested</small>
            )}
            {value === option && <Check size={17} />}
          </button>
        ))}

        <button
          type="button"
          className={`presurvey-option presurvey-other ${value === otherLabel ? 'selected' : ''}`}
          onClick={() => {
            setter(otherLabel)
            setError('')
          }}
        >
          <span>{otherLabel}</span>
          {value === otherLabel && <Check size={17} />}
        </button>

        {value === otherLabel && (
          <input
            className="presurvey-input"
            value={custom}
            onChange={event => setCustom(event.target.value)}
            placeholder="Type your answer..."
            maxLength={120}
            autoFocus
          />
        )}
      </div>
    )
  }

  return (
    <main className="presurvey-page">
      <div className="presurvey-container">
        <button
          className="presurvey-back"
          type="button"
          onClick={step === 0 ? onBack : handlePrevious}
        >
          <ArrowLeft size={17} />
          {step === 0 ? 'Back to demo' : 'Previous question'}
        </button>

        <div className="presurvey-brand">
          <div className="presurvey-brand-icon">
            <Sparkles size={21} />
          </div>
          <span>SkillBiz AI</span>
        </div>

        <div className="presurvey-progress-info">
          <span>Your setup progress</span>
          <strong>{progress}%</strong>
        </div>

        <div
          className="presurvey-progress"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Survey progress"
        >
          <span style={{ width: `${progress}%` }} />
        </div>

        <div className="presurvey-step-info">
          Theme selected · Question {step + 1} of {questions.length}
        </div>

        <div className="presurvey-heading">
          <span className="presurvey-eyebrow">LET'S PERSONALISE SKILLBIZ</span>
          <h1>{currentQuestion.title}</h1>
          <p>{currentQuestion.description}</p>
        </div>

        {step === 0 && (
          <section className="presurvey-section">
            <div className="presurvey-default-note">
              <Sparkles size={16} />
              Suggested answer is highlighted. You can choose any option.
            </div>
            {renderOptions(
              businessType,
              setBusinessType,
              businessOther,
              setBusinessOther,
              true
            )}
          </section>
        )}

        {step === 1 && (
          <section className="presurvey-section">
            <label className="presurvey-label" htmlFor="presurvey-work">
              What specific service or trade do you offer?
            </label>
            <input
              id="presurvey-work"
              className="presurvey-input"
              value={workType}
              onChange={event => setWorkType(event.target.value)}
              placeholder="e.g. Tailoring, phone repairs, catering..."
              maxLength={100}
            />

            <label className="presurvey-label presurvey-second-label" htmlFor="presurvey-city">
              Which city or town do you work in?
            </label>
            <input
              id="presurvey-city"
              className="presurvey-input"
              value={city}
              onChange={event => setCity(event.target.value)}
              placeholder="e.g. Lagos, Kaduna, Abuja..."
              maxLength={100}
            />
            <small>Both answers are optional. City or town only, not your street address.</small>
          </section>
        )}

        {step === 2 && (
          <section className="presurvey-section">
            {renderOptions(
              experience,
              setExperience,
              experienceOther,
              setExperienceOther
            )}
          </section>
        )}

        {step === 3 && (
          <section className="presurvey-section">
            {renderOptions(
              challenge,
              setChallenge,
              challengeOther,
              setChallengeOther
            )}
          </section>
        )}

        {step === 4 && (
          <section className="presurvey-section">
            {renderOptions(
              goal,
              setGoal,
              goalOther,
              setGoalOther
            )}
          </section>
        )}

        {step === 5 && (
          <>
            <section className="presurvey-section">
              {renderOptions(
                source,
                setSource,
                sourceOther,
                setSourceOther
              )}
            </section>

            <section className="presurvey-privacy">
              <div className="presurvey-privacy-icon">
                <ShieldCheck size={21} />
              </div>
              <div>
                <strong>Help us improve SkillBiz</strong>
                <p>
                  You can allow us to use your answers for anonymous
                  product research. If you later create an account,
                  we can link your answers to it.
                </p>
                <p>
                  We do not ask for your name, email address or phone
                  number in this survey. Your choice is optional.
                </p>
                <label className="presurvey-consent">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={event => setConsent(event.target.checked)}
                  />
                  <span>
                    I agree to let SkillBiz use my answers for product research.
                  </span>
                </label>
              </div>
            </section>
          </>
        )}

        {error && (
          <div className="presurvey-error" role="alert">
            {error}
          </div>
        )}

        <div className="presurvey-actions">
          {step > 0 && (
            <button
              type="button"
              className="presurvey-previous"
              onClick={handlePrevious}
              disabled={saving}
            >
              <ArrowLeft size={17} />
              Back
            </button>
          )}

          <button
            type="button"
            className="presurvey-continue"
            onClick={handleNext}
            disabled={saving}
          >
            {saving
              ? 'Saving survey...'
              : step === questions.length - 1
                ? 'Finish'
                : 'Continue'}
            {!saving && <ArrowRight size={18} />}
          </button>
        </div>

        {error && !saving && step === questions.length - 1 && (
          <button
            type="button"
            className="presurvey-skip-save"
            onClick={() => {
              setError('')
              onContinue?.({ surveySaved: false })
            }}
          >
            Continue without saving
          </button>
        )}

        <p className="presurvey-footer">
          A few quick answers help us build tools for real businesses and skilled workers.
        </p>

        <p className="entry-signin">
          Already have an account?{' '}
          <button type="button" onClick={onSignIn}>Sign in</button>
        </p>
      </div>
    </main>
  )
}

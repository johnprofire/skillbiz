import { useState } from 'react'
import { supabase } from './lib/supabase'
import './Onboarding.css'

const BUSINESS_TYPES = [
  'Tailor / Fashion',
  'Food & Catering',
  'Barber / Beauty',
  'Carpenter / Welder',
  'Phone Repair',
  'Graphics / Design',
  'Logistics / Delivery',
  'Market Trading',
  'Makeup Artist',
  'Other',
]

const GOALS = [
  { id: 'track_sales', label: 'Track my sales & expenses' },
  { id: 'get_clients', label: 'Get more clients' },
  { id: 'build_profile', label: 'Build a professional profile' },
  { id: 'manage_team', label: 'Manage my team' },
  { id: 'ai_advice', label: 'Get AI business advice' },
]

export default function Onboarding({ user, onComplete }) {
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [businessType, setBusinessType] = useState('')
  const [goals, setGoals] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function toggleGoal(id) {
    setGoals(prev =>
      prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
    )
  }

  async function finish() {
    if (!name.trim()) { setError('Please enter your name'); return }
    if (!businessType) { setError('Please select what you do'); return }
    if (goals.length === 0) { setError('Pick at least one goal'); return }

    setSaving(true)
    setError('')

    try {
      const { data: existingProfile, error: fetchError } = await supabase
        .from('worker_profiles')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle()

      if (fetchError) throw fetchError

      const profileData = {
        full_name: name.trim(),
        business_type: businessType,
        goals,
        onboarded: true,
        updated_at: new Date().toISOString(),
      }

      const { error: saveError } = existingProfile
        ? await supabase
            .from('worker_profiles')
            .update(profileData)
            .eq('user_id', user.id)
        : await supabase
            .from('worker_profiles')
            .insert({ user_id: user.id, ...profileData })

      if (saveError) throw saveError

      localStorage.setItem(`skillbiz_user_name_${user.id}`, name.trim())
      localStorage.setItem(`skillbiz_onboarded_${user.id}`, 'true')

      onComplete({ name: name.trim(), businessType, goals })
    } catch (err) {
      setError('Something went wrong. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-card">

        {/* Progress dots */}
        <div className="onboarding-dots">
          {[1, 2, 3].map(s => (
            <span key={s} className={`dot ${step >= s ? 'active' : ''}`} />
          ))}
        </div>

        {/* Step 1: Name */}
        {step === 1 && (
          <div className="onboarding-step">
            <h2>What do people call you?</h2>
            <p>This is how SkillBiz will greet you.</p>
            <input
              className="onboarding-input"
              type="text"
              placeholder="Your name or business name"
              value={name}
              onChange={e => { setName(e.target.value); setError('') }}
              autoFocus
              maxLength={60}
            />
            {error && <p className="onboarding-error">{error}</p>}
            <button
              className="onboarding-btn"
              onClick={() => {
                if (!name.trim()) { setError('Please enter your name'); return }
                setError('')
                setStep(2)
              }}
            >
              Continue →
            </button>
          </div>
        )}

        {/* Step 2: Business type */}
        {step === 2 && (
          <div className="onboarding-step">
            <h2>What do you do?</h2>
            <p>Pick the one that fits best.</p>
            <div className="onboarding-grid">
              {BUSINESS_TYPES.map(type => (
                <button
                  key={type}
                  className={`onboarding-chip ${businessType === type ? 'selected' : ''}`}
                  onClick={() => { setBusinessType(type); setError('') }}
                >
                  {type}
                </button>
              ))}
            </div>
            {error && <p className="onboarding-error">{error}</p>}
            <div className="onboarding-nav">
              <button className="onboarding-btn-back" onClick={() => setStep(1)}>← Back</button>
              <button
                className="onboarding-btn"
                onClick={() => {
                  if (!businessType) { setError('Please select what you do'); return }
                  setError('')
                  setStep(3)
                }}
              >
                Continue →
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Goals */}
        {step === 3 && (
          <div className="onboarding-step">
            <h2>What do you want help with?</h2>
            <p>Pick all that apply.</p>
            <div className="onboarding-goals">
              {GOALS.map(goal => (
                <button
                  key={goal.id}
                  className={`onboarding-goal-btn ${goals.includes(goal.id) ? 'selected' : ''}`}
                  onClick={() => { toggleGoal(goal.id); setError('') }}
                >
                  <span className="goal-check">{goals.includes(goal.id) ? '✓' : ''}</span>
                  {goal.label}
                </button>
              ))}
            </div>
            {error && <p className="onboarding-error">{error}</p>}
            <div className="onboarding-nav">
              <button className="onboarding-btn-back" onClick={() => setStep(2)}>← Back</button>
              <button
                className="onboarding-btn"
                onClick={finish}
                disabled={saving}
              >
                {saving ? 'Setting up...' : "Let's go 🚀"}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

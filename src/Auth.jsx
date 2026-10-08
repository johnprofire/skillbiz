import { useState } from 'react'
import { useAuth } from './lib/AuthContext.jsx'

function Auth() {
  const { signIn, signUp } = useAuth()

  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [emailConfirmation, setEmailConfirmation] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setLoading(true)

    if (mode === 'signup') {
      const { data, error } = await signUp(email, password, name)

      if (error) {
        setMessage(error.message)
      } else if (data?.user && !data?.session) {
        setEmailConfirmation(true)
      } else {
        setMessage('Account created successfully.')
      }
    } else {
      const { error } = await signIn(email, password)

      if (error) {
        setMessage(error.message)
      }
    }

    setLoading(false)
  }

  if (emailConfirmation) {
    return (
      <div className="auth-page">
        <div className="auth-card email-confirmation">
          <div className="auth-brand">
            <span>SKILLBIZ</span>
            <small>AI-powered business platform</small>
          </div>

          <div className="confirmation-icon">✓</div>

          <div className="auth-heading">
            <h1>Check your email.</h1>
            <p>
              A confirmation link has been sent to:
            </p>

            <strong className="confirmation-email">
              {email}
            </strong>

            <p className="confirmation-help">
              Open the email and click the confirmation link to activate
              your SkillBiz account.
            </p>
          </div>

          <button
            type="button"
            className="auth-submit"
            onClick={() => {
              setEmailConfirmation(false)
              setMode('signin')
              setMessage('')
              setPassword('')
            }}
          >
            Back to Sign In
          </button>

          <p className="confirmation-note">
            Can't find it? Check your spam or junk folder.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span>SKILLBIZ</span>
          <small>AI-powered business platform</small>
        </div>

        <div className="auth-heading">
          <h1>
            {mode === 'signin'
              ? 'Welcome back.'
              : 'Create your account.'}
          </h1>

          <p>
            {mode === 'signin'
              ? 'Sign in to continue to your SkillBiz dashboard.'
              : 'Create your SkillBiz account and start building your business.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === 'signup' && (
            <label>
              Full name
              <input
                type="text"
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength="6"
              required
            />
          </label>

          {message && (
            <p className="auth-message">{message}</p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? 'Please wait...'
              : mode === 'signin'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'signin' ? (
            <>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup')
                  setMessage('')
                }}
              >
                Create one
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signin')
                  setMessage('')
                }}
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default Auth

import { useState } from 'react'
import { useAuth } from './lib/AuthContext.jsx'

function Auth() {
  const {
    signIn,
    signUp,
    signInWithGoogle,
    sendPasswordReset,
  } = useAuth()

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

    try {
      if (mode === 'forgot') {
        const { error } = await sendPasswordReset(email)
        if (error) throw error
        setMessage('Password reset email sent. Check your inbox and spam folder.')
      } else if (mode === 'signup') {
        const { data, error } = await signUp(email, password, name)
        if (error) throw error

        if (data?.user && !data?.session) {
          setEmailConfirmation(true)
        } else {
          setMessage('Account created successfully.')
        }
      } else {
        const { error } = await signIn(email, password)
        if (error) throw error
      }
    } catch (error) {
      setMessage(error.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setMessage('')
    setLoading(true)
    try {
      const { error } = await signInWithGoogle()
      if (error) throw error
    } catch (error) {
      setMessage(error.message || 'Google sign-in failed.')
      setLoading(false)
    }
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
            <p>A confirmation link has been sent to:</p>
            <strong className="confirmation-email">{email}</strong>
            <p className="confirmation-help">
              Open the email and click the link to activate your SkillBiz account.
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

  const isForgot = mode === 'forgot'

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
              : mode === 'signup'
                ? 'Create your account.'
                : 'Reset your password.'}
          </h1>
          <p>
            {mode === 'signin'
              ? 'Sign in to continue to your SkillBiz dashboard.'
              : mode === 'signup'
                ? 'Create your SkillBiz account and start building your business.'
                : 'Enter your email and we will send you a password reset link.'}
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

          {!isForgot && (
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
          )}

          {mode === 'signin' && (
            <div className="auth-switch">
              <button
                type="button"
                onClick={() => {
                  setMode('forgot')
                  setMessage('')
                }}
              >
                Forgot password?
              </button>
            </div>
          )}

          {message && <p className="auth-message">{message}</p>}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? 'Please wait...'
              : mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                  ? 'Create Account'
                  : 'Send Reset Email'}
          </button>
        </form>

        {mode === 'signin' && (
          <>
            <div className="auth-switch">or continue with</div>
            <button
              type="button"
              className="auth-submit"
              onClick={handleGoogle}
              disabled={loading}
            >
              <span aria-hidden="true">G</span> Continue with Google
            </button>
          </>
        )}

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
              Remembered your password or need to sign in?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signin')
                  setMessage('')
                }}
              >
                Back to Sign In
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function PasswordReset() {
  const { updatePassword, clearPasswordRecovery } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const { error } = await updatePassword(password)
      if (error) throw error
      setSuccess(true)
      setMessage('Password updated successfully. You can now continue to SkillBiz.')
    } catch (error) {
      setMessage(error.message || 'Could not update password. Request a new reset link.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span>SKILLBIZ</span>
          <small>AI-powered business platform</small>
        </div>
        <div className="auth-heading">
          <h1>Choose a new password.</h1>
          <p>Enter your new password twice to confirm it.</p>
        </div>
        {success ? (
          <>
            {message && <p className="auth-message">{message}</p>}
            <button
              className="auth-submit"
              type="button"
              onClick={() => {
                clearPasswordRecovery()
                window.location.href = '/'
              }}
            >
              Continue to SkillBiz
            </button>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <label>
              New password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength="6"
                autoComplete="new-password"
                required
              />
            </label>
            <label>
              Confirm new password
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength="6"
                autoComplete="new-password"
                required
              />
            </label>
            {message && <p className="auth-message">{message}</p>}
            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default Auth

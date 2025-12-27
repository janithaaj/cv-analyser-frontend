import { useState } from 'react'
import { Link } from 'react-router-dom'

const ForgotPassword = () => {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const validate = () => {
    if (!email.trim()) {
      setError('Email is required')
      return false
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address')
      return false
    }
    setError(undefined)
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) {
      return
    }

    setIsLoading(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      console.log('Forgot password for:', email)
      setIsSubmitted(true)
    } finally {
      setIsLoading(false)
    }
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: '#374151',
    marginBottom: '0.5rem',
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.5rem 0.75rem',
    borderRadius: '0.5rem',
    fontSize: '1rem',
    outline: 'none',
    border: `1px solid ${error ? '#ef4444' : '#d1d5db'}`,
  }

  const errorTextStyle: React.CSSProperties = {
    marginTop: '0.5rem',
    fontSize: '0.875rem',
    color: '#ef4444',
  }

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '0.5rem',
        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
        padding: '2rem',
        width: '100%',
      }}
    >
      <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#111827', marginBottom: '0.5rem' }}>
        Forgot password
      </h2>
      <p style={{ fontSize: '0.875rem', color: '#4b5563', marginBottom: '1.5rem' }}>
        Enter your work email and we’ll send you a link to reset your password.
      </p>

      {isSubmitted ? (
        <div
          style={{
            backgroundColor: '#ecfdf3',
            borderRadius: '0.5rem',
            padding: '1rem',
            border: '1px solid #22c55e',
            color: '#166534',
            fontSize: '0.875rem',
            marginBottom: '1rem',
          }}
        >
          If an account exists for <strong>{email}</strong>, you will receive a password reset email shortly.
        </div>
      ) : null}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div>
          <label htmlFor="email" style={labelStyle}>
            Work email <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
            style={inputStyle}
          />
          {error && <p style={errorTextStyle}>{error}</p>}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          style={{
            width: '100%',
            padding: '0.75rem 1rem',
            backgroundColor: isLoading ? '#9ca3af' : '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '0.5rem',
            fontSize: '1rem',
            fontWeight: 500,
            cursor: isLoading ? 'not-allowed' : 'pointer',
            transition: 'background-color 0.2s',
          }}
        >
          {isLoading ? 'Sending link...' : 'Send reset link'}
        </button>
      </form>

      <div
        style={{
          marginTop: '1.5rem',
          fontSize: '0.875rem',
          color: '#4b5563',
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <Link to="/login" style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}>
          Back to sign in
        </Link>
        <Link to="/signup" style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}>
          Create account
        </Link>
      </div>
    </div>
  )
}

export default ForgotPassword


import { useState } from 'react'
import { Link } from 'react-router-dom'

const ResetPassword = () => {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({})
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  const validateForm = () => {
    const newErrors: { password?: string; confirmPassword?: string } = {}

    if (!password) {
      newErrors.password = 'Password is required'
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password'
    } else if (confirmPassword !== password) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsLoading(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      console.log('Password reset')
      setIsSuccess(true)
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

  const inputBase: React.CSSProperties = {
    width: '100%',
    padding: '0.5rem 0.75rem',
    borderRadius: '0.5rem',
    fontSize: '1rem',
    outline: 'none',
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
        Reset password
      </h2>
      <p style={{ fontSize: '0.875rem', color: '#4b5563', marginBottom: '1.5rem' }}>
        Choose a new password for your account.
      </p>

      {isSuccess ? (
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
          Your password has been reset successfully. You can now{' '}
          <Link to="/login" style={{ color: '#166534', fontWeight: 600 }}>
            sign in
          </Link>
          .
        </div>
      ) : null}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div>
          <label htmlFor="password" style={labelStyle}>
            New password <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter a new password"
            autoComplete="new-password"
            style={{
              ...inputBase,
              border: `1px solid ${errors.password ? '#ef4444' : '#d1d5db'}`,
            }}
          />
          {errors.password && <p style={errorTextStyle}>{errors.password}</p>}
        </div>

        <div>
          <label htmlFor="confirmPassword" style={labelStyle}>
            Confirm new password <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
            autoComplete="new-password"
            style={{
              ...inputBase,
              border: `1px solid ${errors.confirmPassword ? '#ef4444' : '#d1d5db'}`,
            }}
          />
          {errors.confirmPassword && <p style={errorTextStyle}>{errors.confirmPassword}</p>}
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
          {isLoading ? 'Updating password...' : 'Reset password'}
        </button>
      </form>

      {!isSuccess && (
        <p
          style={{
            marginTop: '1.5rem',
            fontSize: '0.875rem',
            color: '#4b5563',
            textAlign: 'center',
          }}
        >
          Remembered your password?{' '}
          <Link to="/login" style={{ color: '#2563eb', fontWeight: 500 }}>
            Back to sign in
          </Link>
        </p>
      )}
    </div>
  )
}

export default ResetPassword


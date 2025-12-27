import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authService } from '../services/auth.service'
import { STORAGE_KEYS } from '../utils/constants'

const Signup = () => {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState<'HR' | 'ADMIN' | 'MANAGER'>('HR')
  const [errors, setErrors] = useState<{ fullName?: string; email?: string; password?: string; confirmPassword?: string; general?: string }>({})
  const [isLoading, setIsLoading] = useState(false)

  const validateForm = () => {
    const newErrors: { fullName?: string; email?: string; password?: string; confirmPassword?: string } = {}

    if (!fullName.trim()) {
      newErrors.fullName = 'Full name is required'
    }

    if (!email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Please enter a valid email address'
    }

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
    setErrors({})

    try {
      const response = await authService.register({
        email: email.trim(),
        password,
        name: fullName.trim(),
        role,
      })

      // Store tokens and user data (if registration also logs in)
      if (response.data?.accessToken) {
        localStorage.setItem(STORAGE_KEYS.TOKEN, response.data.accessToken)
        if (response.data.refreshToken) {
          localStorage.setItem('refreshToken', response.data.refreshToken)
        }
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(response.data.user))
      }

      // Navigate to login page with success message
      navigate('/login', { 
        state: { message: response.message || 'Account created successfully! Please sign in.' } 
      })
    } catch (error: any) {
      console.error('Signup error:', error)
      
      // Handle API errors
      if (error.response?.status === 409) {
        setErrors({ email: 'This email is already registered' })
      } else if (error.response?.data?.error) {
        const errorData = error.response.data as { success?: boolean; error?: string }
        setErrors({ general: errorData.error || 'Failed to create account' })
      } else if (error.response?.data?.message) {
        setErrors({ general: error.response.data.message })
      } else {
        setErrors({ general: 'Failed to create account. Please try again.' })
      }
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

  const inputBaseStyle: React.CSSProperties = {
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
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div>
          <label htmlFor="fullName" style={labelStyle}>
            Full name <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id="fullName"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Jane Doe"
            required
            style={{
              ...inputBaseStyle,
              border: `1px solid ${errors.fullName ? '#ef4444' : '#d1d5db'}`,
            }}
          />
          {errors.fullName && <p style={errorTextStyle}>{errors.fullName}</p>}
        </div>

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
            required
            autoComplete="email"
            style={{
              ...inputBaseStyle,
              border: `1px solid ${errors.email ? '#ef4444' : '#d1d5db'}`,
            }}
          />
          {errors.email && <p style={errorTextStyle}>{errors.email}</p>}
        </div>

        <div>
          <label htmlFor="password" style={labelStyle}>
            Password <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a strong password"
            required
            autoComplete="new-password"
            style={{
              ...inputBaseStyle,
              border: `1px solid ${errors.password ? '#ef4444' : '#d1d5db'}`,
            }}
          />
          {errors.password && <p style={errorTextStyle}>{errors.password}</p>}
        </div>

        <div>
          <label htmlFor="confirmPassword" style={labelStyle}>
            Confirm password <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            required
            autoComplete="new-password"
            style={{
              ...inputBaseStyle,
              border: `1px solid ${errors.confirmPassword ? '#ef4444' : '#d1d5db'}`,
            }}
          />
          {errors.confirmPassword && <p style={errorTextStyle}>{errors.confirmPassword}</p>}
        </div>

        <div>
          <label htmlFor="role" style={labelStyle}>
            Role <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value as 'HR' | 'ADMIN' | 'MANAGER')}
            required
            style={{
              ...inputBaseStyle,
              border: '1px solid #d1d5db',
              cursor: 'pointer',
            }}
          >
            <option value="HR">HR</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Manager</option>
          </select>
        </div>

        {errors.general && (
          <div style={{
            padding: '0.75rem',
            borderRadius: '0.5rem',
            backgroundColor: '#fee2e2',
            border: '1px solid #ef4444',
            color: '#991b1b',
            fontSize: '0.875rem',
          }}>
            {errors.general}
          </div>
        )}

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
          {isLoading ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p
        style={{
          marginTop: '1.5rem',
          fontSize: '0.875rem',
          color: '#4b5563',
          textAlign: 'center',
        }}
      >
        Already have an account?{' '}
        <Link to="/login" style={{ color: '#2563eb', fontWeight: 500, textDecoration: 'none' }}>
          Sign in
        </Link>
      </p>
    </div>
  )
}

export default Signup


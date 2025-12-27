import { useState, useEffect } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { authService } from '../services/auth.service'
import { STORAGE_KEYS } from '../utils/constants'

const Login = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({})
  const [isLoading, setIsLoading] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    // Check for success message from signup
    if (location.state?.message) {
      setSuccessMessage(location.state.message)
      // Clear message after 5 seconds
      const timer = setTimeout(() => setSuccessMessage(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [location.state])

  const validateForm = () => {
    const newErrors: { email?: string; password?: string } = {}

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

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value)
    if (errors.email) {
      setErrors((prev) => ({ ...prev, email: undefined }))
    }
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value)
    if (errors.password) {
      setErrors((prev) => ({ ...prev, password: undefined }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsLoading(true)
    setErrors({})
    setSuccessMessage(null)

    try {
      const response = await authService.login({
        email: email.trim(),
        password,
      })

      // Verify response structure
      if (response.success && response.data) {
        // Store tokens and user data
        localStorage.setItem(STORAGE_KEYS.TOKEN, response.data.accessToken)
        if (response.data.refreshToken) {
          localStorage.setItem('refreshToken', response.data.refreshToken)
        }
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(response.data.user))

        // Dispatch custom event to notify App.tsx of auth change
        window.dispatchEvent(new Event('auth-change'))

        // Navigate to dashboard
        navigate('/', { replace: true })
      } else {
        setErrors({ general: 'Invalid response from server' })
      }
    } catch (error: any) {
      console.error('Login error:', error)
      
      // Handle API errors
      if (error.response?.status === 429) {
        const errorMessage = error.message || 'Too many login attempts. Please wait a few moments before trying again.'
        setErrors({ general: errorMessage })
      } else if (error.response?.status === 401) {
        const errorData = error.response.data as { success?: boolean; error?: string }
        const errorMessage = errorData?.error || 'Invalid email or password'
        setErrors({
          email: errorMessage,
          password: errorMessage,
        })
      } else if (error.response?.data?.error) {
        setErrors({ general: error.response.data.error })
      } else if (error.response?.data?.message) {
        setErrors({ general: error.response.data.message })
      } else if (error.message) {
        setErrors({ general: error.message })
      } else {
        setErrors({ general: 'Failed to sign in. Please try again.' })
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div style={{ 
      backgroundColor: '#ffffff', 
      borderRadius: '0.5rem', 
      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', 
      padding: '2rem', 
      width: '100%' 
    }}>
      {successMessage && (
        <div style={{
          padding: '0.75rem',
          borderRadius: '0.5rem',
          backgroundColor: '#ecfdf5',
          border: '1px solid #10b981',
          color: '#166534',
          fontSize: '0.875rem',
          marginBottom: '1rem',
        }}>
          {successMessage}
        </div>
      )}

      {errors.general && (
        <div style={{
          padding: '0.75rem',
          borderRadius: '0.5rem',
          backgroundColor: errors.general.includes('Too many') ? '#fef3c7' : '#fee2e2',
          border: `1px solid ${errors.general.includes('Too many') ? '#f59e0b' : '#ef4444'}`,
          color: errors.general.includes('Too many') ? '#92400e' : '#991b1b',
          fontSize: '0.875rem',
          marginBottom: '1rem',
        }}>
          {errors.general}
          {errors.general.includes('Too many') && (
            <p style={{ marginTop: '0.5rem', fontSize: '0.75rem', opacity: 0.9 }}>
              The system is automatically retrying. Please wait...
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div>
          <label 
            htmlFor="email"
            style={{ 
              display: 'block', 
              fontSize: '0.875rem', 
              fontWeight: '500', 
              color: '#374151', 
              marginBottom: '0.5rem' 
            }}
          >
            Email <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={handleEmailChange}
            placeholder="you@example.com"
            required
            autoComplete="email"
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem',
              border: `1px solid ${errors.email ? '#ef4444' : '#d1d5db'}`,
              borderRadius: '0.5rem',
              fontSize: '1rem',
              outline: 'none',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#3b82f6'
              e.target.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)'
            }}
            onBlur={(e) => {
              e.target.style.borderColor = errors.email ? '#ef4444' : '#d1d5db'
              e.target.style.boxShadow = 'none'
            }}
          />
          {errors.email && (
            <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#ef4444' }}>
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label 
            htmlFor="password"
            style={{ 
              display: 'block', 
              fontSize: '0.875rem', 
              fontWeight: '500', 
              color: '#374151', 
              marginBottom: '0.5rem' 
            }}
          >
            Password <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={handlePasswordChange}
            placeholder="••••••••"
            required
            autoComplete="current-password"
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem',
              border: `1px solid ${errors.password ? '#ef4444' : '#d1d5db'}`,
              borderRadius: '0.5rem',
              fontSize: '1rem',
              outline: 'none',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#3b82f6'
              e.target.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)'
            }}
            onBlur={(e) => {
              e.target.style.borderColor = errors.password ? '#ef4444' : '#d1d5db'
              e.target.style.boxShadow = 'none'
            }}
          />
          {errors.password && (
            <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#ef4444' }}>
              {errors.password}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <input
              id="remember-me"
              name="remember-me"
              type="checkbox"
              style={{ width: '1rem', height: '1rem', marginRight: '0.5rem' }}
            />
            <label
              htmlFor="remember-me"
              style={{ fontSize: '0.875rem', color: '#374151' }}
            >
              Remember me
            </label>
          </div>

          <Link
            to="/forgot-password"
            style={{ 
              fontSize: '0.875rem', 
              fontWeight: '500', 
              color: '#2563eb',
              textDecoration: 'none'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#1d4ed8')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#2563eb')}
          >
            Forgot password?
          </Link>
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
            fontWeight: '500',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            transition: 'background-color 0.2s',
          }}
          onMouseEnter={(e) => {
            if (!isLoading) {
              e.currentTarget.style.backgroundColor = '#1d4ed8'
            }
          }}
          onMouseLeave={(e) => {
            if (!isLoading) {
              e.currentTarget.style.backgroundColor = '#2563eb'
            }
          }}
        >
          {isLoading ? 'Signing in...' : 'Sign in'}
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
        Don't have an account?{' '}
        <Link to="/signup" style={{ color: '#2563eb', fontWeight: 500, textDecoration: 'none' }}>
          Create one
        </Link>
      </p>
    </div>
  )
}

export default Login

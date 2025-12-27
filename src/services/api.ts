import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    // Don't set Content-Type for FormData - let browser set it with boundary
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type']
    }
    
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Retry configuration for rate limiting
const MAX_RETRIES = 3
const RETRY_DELAY = 1000 // Start with 1 second

// Helper function to delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// Response interceptor with retry logic for 429 errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // Handle 429 (Too Many Requests) with retry logic
    if (error.response?.status === 429 && !originalRequest._retry) {
      originalRequest._retry = true
      originalRequest._retryCount = originalRequest._retryCount || 0

      if (originalRequest._retryCount < MAX_RETRIES) {
        originalRequest._retryCount++
        
        // Longer delay for auth endpoints (login/register)
        const isAuthEndpoint = originalRequest.url?.includes('/auth/login') || originalRequest.url?.includes('/auth/register')
        const baseDelay = isAuthEndpoint ? RETRY_DELAY * 2 : RETRY_DELAY // 2 seconds for auth, 1 second for others
        
        // Calculate delay with exponential backoff
        const retryDelay = baseDelay * Math.pow(2, originalRequest._retryCount - 1)
        
        // Check if response has Retry-After header
        const retryAfter = error.response?.headers['retry-after'] || error.response?.headers['Retry-After']
        const delayMs = retryAfter ? parseInt(retryAfter) * 1000 : retryDelay
        
        console.warn(`Rate limited. Retrying request in ${delayMs}ms (attempt ${originalRequest._retryCount}/${MAX_RETRIES})...`)
        
        await delay(delayMs)
        
        // Retry the request
        return api(originalRequest)
      } else {
        console.error('Max retries reached for rate-limited request')
        const errorMessage = originalRequest.url?.includes('/auth/') 
          ? 'Too many login attempts. Please wait a few moments before trying again.'
          : 'Too many requests. Please wait a moment and try again.'
        return Promise.reject(new Error(errorMessage))
      }
    }

    if (error.response?.status === 401) {
      // Handle unauthorized - clear tokens and redirect to login
      localStorage.removeItem('token')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('user')
      
      // Redirect to login if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    
    // Format error response to match API structure
    if (error.response?.data) {
      // If error response has the expected format, return it as is
      return Promise.reject(error)
    }
    
    return Promise.reject(error)
  }
)

export default api


import api from './api'
import { API_ENDPOINTS } from '../utils/constants'
import { STORAGE_KEYS } from '../utils/constants'

export interface RegisterData {
  email: string
  password: string
  name: string
  role?: 'HR' | 'ADMIN' | 'MANAGER'
}

export interface LoginData {
  email: string
  password: string
}

export interface User {
  _id: string
  email: string
  name: string
  role: string
  createdAt: string
  updatedAt: string
}

export interface AuthSuccessResponse {
  success: true
  message: string
  data: {
    user: User
    accessToken: string
    refreshToken: string
  }
}

export interface AuthErrorResponse {
  success: false
  error: string
}

export type AuthResponse = AuthSuccessResponse | AuthErrorResponse

export const authService = {
  register: async (data: RegisterData): Promise<AuthSuccessResponse> => {
    const response = await api.post<AuthSuccessResponse>(API_ENDPOINTS.AUTH.REGISTER, {
      email: data.email,
      password: data.password,
      name: data.name,
      role: data.role || 'HR',
    })
    return response.data
  },

  login: async (data: LoginData): Promise<AuthSuccessResponse> => {
    const response = await api.post<AuthSuccessResponse>(API_ENDPOINTS.AUTH.LOGIN, data)
    return response.data
  },

  logout: async (): Promise<void> => {
    try {
      await api.post(API_ENDPOINTS.AUTH.LOGOUT)
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      localStorage.removeItem(STORAGE_KEYS.TOKEN)
      localStorage.removeItem('refreshToken')
      localStorage.removeItem(STORAGE_KEYS.USER)
    }
  },

  refreshToken: async (): Promise<AuthSuccessResponse> => {
    const response = await api.post<AuthSuccessResponse>(API_ENDPOINTS.AUTH.REFRESH)
    return response.data
  },
}


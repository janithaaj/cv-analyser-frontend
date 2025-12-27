import api from './api'
import { API_ENDPOINTS } from '../utils/constants'

export interface Report {
  _id?: string
  name: string
  type: 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'CUSTOM'
  data?: any
  filePath?: string
  userId?: string
  generatedAt?: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateReportData {
  name: string
  type: 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'CUSTOM'
  startDate?: string
  endDate?: string
}

export interface ReportSuccessResponse {
  success: true
  message: string
  data: Report
}

export interface Pagination {
  page?: number
  limit?: number
  total?: number
  pages?: number
}

export interface ReportListResponse {
  success: true
  message?: string
  data: Report[] | {
    reports: Report[]
    pagination: Pagination
  }
}

export interface ReportErrorResponse {
  success: false
  error: string
}

export const reportsService = {
  getReports: async (params?: { page?: number; limit?: number }): Promise<ReportListResponse> => {
    const response = await api.get<ReportListResponse>(API_ENDPOINTS.REPORTS.LIST, { params })
    return response.data
  },

  getReportById: async (id: string): Promise<ReportSuccessResponse> => {
    const response = await api.get<ReportSuccessResponse>(`/reports/${id}`)
    return response.data
  },

  generateReport: async (data: CreateReportData): Promise<ReportSuccessResponse> => {
    const response = await api.post<ReportSuccessResponse>(API_ENDPOINTS.REPORTS.GENERATE, data)
    return response.data
  },

  downloadReport: async (id: string): Promise<Blob> => {
    try {
      const response = await api.get(API_ENDPOINTS.REPORTS.DOWNLOAD(id), {
        responseType: 'blob',
        validateStatus: (status) => status < 500, // Don't throw for 4xx errors, we'll handle them
      })

      // Check if response is an error (status >= 400)
      if (response.status >= 400) {
        // Try to parse error message from blob
        if (response.data instanceof Blob) {
          const text = await response.data.text()
          try {
            const errorData = JSON.parse(text)
            throw new Error(errorData.error || errorData.message || `Failed to download report (${response.status})`)
          } catch {
            throw new Error(`Failed to download report: ${response.statusText || 'File not found'}`)
          }
        }
        throw new Error(`Failed to download report: ${response.statusText || 'File not found'}`)
      }

      // Validate that we got a blob
      if (!(response.data instanceof Blob)) {
        throw new Error('Invalid response format: expected file blob')
      }

      return response.data
    } catch (error: any) {
      // If it's already an Error with a message, rethrow it
      if (error instanceof Error) {
        throw error
      }
      // Otherwise, create a new error
      throw new Error(error?.response?.data?.error || error?.message || 'Failed to download report')
    }
  },

  deleteReport: async (id: string): Promise<void> => {
    await api.delete(`/reports/${id}`)
  },
}


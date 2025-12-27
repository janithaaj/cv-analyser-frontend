import api from './api'
import { API_ENDPOINTS } from '../utils/constants'

export interface CV {
  _id?: string
  fileName: string
  filePath: string
  fileSize: number
  mimeType: string
  status: 'UPLOADED' | 'ANALYZING' | 'ANALYZED' | 'FAILED'
  matchScore?: number
  jobId?: string | {
    _id: string
    title: string
    company: string
  }
  candidateId: string | {
    _id: string
    name: string
    email: string
  }
  analysisData?: any
  uploadedAt?: string
  analyzedAt?: string
  createdAt?: string
  updatedAt?: string
}

export interface UploadCVData {
  file: File
  candidateId: string
  jobId?: string
}

export interface CVSuccessResponse {
  success: true
  message: string
  data: CV
}

export interface Pagination {
  page?: number
  limit?: number
  total?: number
  pages?: number
}

export interface CVListResponse {
  success: true
  message?: string
  data: CV[] | {
    cvs: CV[]
    pagination: Pagination
  }
}

export interface CVErrorResponse {
  success: false
  error: string
}

export const cvsService = {
  getCVs: async (params?: { jobId?: string; status?: string; search?: string }): Promise<CVListResponse> => {
    const response = await api.get<CVListResponse>(API_ENDPOINTS.CVS.LIST, { params })
    return response.data
  },

  getCVById: async (id: string): Promise<CVSuccessResponse> => {
    const response = await api.get<CVSuccessResponse>(API_ENDPOINTS.CVS.GET(id))
    return response.data
  },

  uploadCV: async (data: UploadCVData): Promise<CVSuccessResponse> => {
    const formData = new FormData()
    formData.append('cv', data.file) // API expects 'cv' field name
    formData.append('candidateId', data.candidateId)
    if (data.jobId) {
      formData.append('jobId', data.jobId)
    }

    const response = await api.post<CVSuccessResponse>(API_ENDPOINTS.CVS.UPLOAD, formData)
    return response.data
  },

  analyzeCV: async (id: string): Promise<CVSuccessResponse> => {
    const response = await api.post<CVSuccessResponse>(API_ENDPOINTS.CVS.ANALYZE(id))
    return response.data
  },

  deleteCV: async (id: string): Promise<void> => {
    await api.delete(API_ENDPOINTS.CVS.DELETE(id))
  },

  downloadCV: async (id: string): Promise<Blob> => {
    const response = await api.get(API_ENDPOINTS.CVS.DOWNLOAD(id), {
      responseType: 'blob',
    })
    return response.data
  },
}


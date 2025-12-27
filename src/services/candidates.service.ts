import api from './api'
import { API_ENDPOINTS } from '../utils/constants'

export interface Candidate {
  _id?: string
  name: string
  email: string
  phone?: string
  location?: string
  experience?: string
  skills: string[]
  matchScore?: number
  status: 'NEW' | 'SHORTLISTED' | 'INTERVIEWED' | 'OFFERED' | 'HIRED' | 'REJECTED'
  jobId?: string
  lastContact?: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateCandidateData {
  name: string
  email: string
  phone?: string
  location?: string
  experience?: string
  skills?: string[]
  jobId?: string
  status?: 'NEW' | 'SHORTLISTED' | 'INTERVIEWED' | 'OFFERED' | 'HIRED' | 'REJECTED'
}

export interface CandidateSuccessResponse {
  success: true
  message: string
  data: Candidate
}

export interface Pagination {
  page?: number
  limit?: number
  total?: number
  pages?: number
}

export interface CandidateListResponse {
  success: true
  message?: string
  data: Candidate[] | {
    candidates: Candidate[]
    pagination: Pagination
  }
}

export interface CandidateErrorResponse {
  success: false
  error: string
}

export const candidatesService = {
  getCandidates: async (params?: { 
    jobId?: string
    status?: string
    search?: string
    page?: number
    limit?: number
  }): Promise<CandidateListResponse> => {
    const response = await api.get<CandidateListResponse>(API_ENDPOINTS.CANDIDATES.LIST, { params })
    return response.data
  },

  getCandidateById: async (id: string): Promise<CandidateSuccessResponse> => {
    const response = await api.get<CandidateSuccessResponse>(API_ENDPOINTS.CANDIDATES.GET(id))
    return response.data
  },

  createCandidate: async (data: CreateCandidateData): Promise<CandidateSuccessResponse> => {
    const response = await api.post<CandidateSuccessResponse>(API_ENDPOINTS.CANDIDATES.CREATE, data)
    return response.data
  },

  updateCandidate: async (id: string, data: Partial<CreateCandidateData>): Promise<CandidateSuccessResponse> => {
    const response = await api.put<CandidateSuccessResponse>(API_ENDPOINTS.CANDIDATES.UPDATE(id), data)
    return response.data
  },

  deleteCandidate: async (id: string): Promise<void> => {
    await api.delete(API_ENDPOINTS.CANDIDATES.DELETE(id))
  },

  getCandidateCVs: async (id: string): Promise<{ success: true; data: any[] }> => {
    const response = await api.get(`/candidates/${id}/cvs`)
    return response.data
  },
}


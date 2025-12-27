import api from './api'
import { API_ENDPOINTS } from '../utils/constants'

export interface Interview {
  _id?: string
  candidateId: string | {
    _id: string
    name: string
    email?: string
  }
  jobId?: string | {
    _id: string
    title: string
    company?: string
  }
  interviewerId: string | {
    _id: string
    name: string
    email?: string
  }
  date: string
  time: string
  duration: number // in minutes
  type: 'VIDEO_CALL' | 'IN_PERSON' | 'PHONE'
  location: string
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED'
  notes?: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateInterviewData {
  candidateId: string
  jobId?: string
  interviewerId: string
  date: string
  time: string
  duration: number
  type: 'VIDEO_CALL' | 'IN_PERSON' | 'PHONE'
  location: string
  status?: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED'
  notes?: string
}

export interface InterviewSuccessResponse {
  success: true
  message: string
  data: Interview
}

export interface Pagination {
  page?: number
  limit?: number
  total?: number
  pages?: number
}

export interface InterviewListResponse {
  success: true
  message?: string
  data: Interview[] | {
    interviews: Interview[]
    pagination: Pagination
  }
}

export interface InterviewErrorResponse {
  success: false
  error: string
}

export const interviewsService = {
  getInterviews: async (params?: {
    candidateId?: string
    jobId?: string
    status?: string
    date?: string
    page?: number
    limit?: number
  }): Promise<InterviewListResponse> => {
    const response = await api.get<InterviewListResponse>(API_ENDPOINTS.INTERVIEWS.LIST, { params })
    return response.data
  },

  getInterviewById: async (id: string): Promise<InterviewSuccessResponse> => {
    const response = await api.get<InterviewSuccessResponse>(API_ENDPOINTS.INTERVIEWS.GET(id))
    return response.data
  },

  createInterview: async (data: CreateInterviewData): Promise<InterviewSuccessResponse> => {
    const response = await api.post<InterviewSuccessResponse>(API_ENDPOINTS.INTERVIEWS.CREATE, data)
    return response.data
  },

  updateInterview: async (id: string, data: Partial<CreateInterviewData>): Promise<InterviewSuccessResponse> => {
    const response = await api.put<InterviewSuccessResponse>(API_ENDPOINTS.INTERVIEWS.UPDATE(id), data)
    return response.data
  },

  deleteInterview: async (id: string): Promise<void> => {
    await api.delete(API_ENDPOINTS.INTERVIEWS.DELETE(id))
  },
}


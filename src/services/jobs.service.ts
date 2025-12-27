import api from './api'
import { API_ENDPOINTS } from '../utils/constants'

export interface Job {
  _id?: string
  title: string
  description?: string
  company: string
  location: string
  type: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP'
  status: 'DRAFT' | 'ACTIVE' | 'CLOSED'
  postedDate?: string
  views?: number
  userId?: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateJobData {
  title: string
  description?: string
  company: string
  location: string
  type: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP'
  status?: 'DRAFT' | 'ACTIVE' | 'CLOSED'
}

export interface JobsSuccessResponse {
  success: true
  message: string
  data: Job
}

export interface Pagination {
  page?: number
  limit?: number
  total?: number
  pages?: number
}

export interface JobsListResponse {
  success: true
  message?: string
  data: {
    jobs: Job[]
    pagination: Pagination
  }
}

export interface JobsErrorResponse {
  success: false
  error: string
}

export const jobsService = {
  getJobs: async (params?: { status?: string; search?: string; page?: number; limit?: number }): Promise<JobsListResponse> => {
    const response = await api.get<JobsListResponse>(API_ENDPOINTS.JOBS.LIST, { params })
    return response.data
  },

  getJobById: async (id: string): Promise<JobsSuccessResponse> => {
    const response = await api.get<JobsSuccessResponse>(API_ENDPOINTS.JOBS.GET(id))
    return response.data
  },

  createJob: async (data: CreateJobData): Promise<JobsSuccessResponse> => {
    const response = await api.post<JobsSuccessResponse>(API_ENDPOINTS.JOBS.CREATE, data)
    return response.data
  },

  updateJob: async (id: string, data: Partial<CreateJobData>): Promise<JobsSuccessResponse> => {
    const response = await api.put<JobsSuccessResponse>(API_ENDPOINTS.JOBS.UPDATE(id), data)
    return response.data
  },

  deleteJob: async (id: string): Promise<void> => {
    await api.delete(API_ENDPOINTS.JOBS.DELETE(id))
  },
}


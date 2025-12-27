// API Endpoints
export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
  },
  JOBS: {
    LIST: '/jobs',
    CREATE: '/jobs',
    GET: (id: string) => `/jobs/${id}`,
    UPDATE: (id: string) => `/jobs/${id}`,
    DELETE: (id: string) => `/jobs/${id}`,
  },
  CVS: {
    UPLOAD: '/cvs/upload',
    LIST: '/cvs',
    GET: (id: string) => `/cvs/${id}`,
    ANALYZE: (id: string) => `/cvs/${id}/analyze`,
    DOWNLOAD: (id: string) => `/cvs/${id}/download`,
    DELETE: (id: string) => `/cvs/${id}`,
  },
  CANDIDATES: {
    LIST: '/candidates',
    CREATE: '/candidates',
    GET: (id: string) => `/candidates/${id}`,
    UPDATE: (id: string) => `/candidates/${id}`,
    DELETE: (id: string) => `/candidates/${id}`,
    RANK: '/candidates/rank',
    CVS: (id: string) => `/candidates/${id}/cvs`,
  },
  INTERVIEWS: {
    LIST: '/interviews',
    CREATE: '/interviews',
    GET: (id: string) => `/interviews/${id}`,
    UPDATE: (id: string) => `/interviews/${id}`,
    DELETE: (id: string) => `/interviews/${id}`,
  },
      REPORTS: {
        GENERATE: '/reports/generate',
        LIST: '/reports',
        GET: (id: string) => `/reports/${id}`,
        DOWNLOAD: (id: string) => `/reports/${id}/download`,
        DELETE: (id: string) => `/reports/${id}`,
      },
} as const

// Local Storage Keys
export const STORAGE_KEYS = {
  TOKEN: 'token',
  USER: 'user',
  THEME: 'theme',
} as const

// Route Paths
export const ROUTES = {
  LOGIN: '/login',
  DASHBOARD: '/',
  JOBS: '/jobs',
  CVS: '/cvs',
  CANDIDATES: '/candidates',
  INTERVIEWS: '/interviews',
  REPORTS: '/reports',
} as const


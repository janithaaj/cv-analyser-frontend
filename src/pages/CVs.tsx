import { useState, useRef, useEffect } from 'react'
import { FiUpload, FiSearch, FiFileText, FiDownload, FiEye, FiTrash2, FiCheckCircle, FiClock, FiXCircle, FiX, FiPlay } from 'react-icons/fi'
import Modal from '../components/Modal'
import { cvsService } from '../services/cvs.service'
import { jobsService } from '../services/jobs.service'
import { candidatesService } from '../services/candidates.service'
import type { Job } from '../services/jobs.service'
import type { Candidate } from '../services/candidates.service'
import type { CV } from '../services/cvs.service'

const CVs = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [candidateId, setCandidateId] = useState('')
  const [jobId, setJobId] = useState('')
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [jobs, setJobs] = useState<Job[]>([])
  const [isLoadingJobs, setIsLoadingJobs] = useState(false)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(false)
  const [cvs, setCvs] = useState<CV[]>([])
  const [isLoadingCVs, setIsLoadingCVs] = useState(true)
  const [cvsError, setCvsError] = useState<string | null>(null)
  const [candidateMap, setCandidateMap] = useState<Record<string, Candidate>>({})
  const [jobMap, setJobMap] = useState<Record<string, Job>>({})
  const [viewingCV, setViewingCV] = useState<CV | null>(null)
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [analyzingCVId, setAnalyzingCVId] = useState<string | null>(null)
  const [deletingCVId, setDeletingCVId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Debounce search input
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }
    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, 500)

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [searchQuery])

  // Fetch CVs from API
  useEffect(() => {
    fetchCVs()
  }, [debouncedSearch])

  // Fetch jobs and candidates when modal opens
  useEffect(() => {
    if (isUploadModalOpen) {
      fetchJobs()
      fetchCandidates()
    }
  }, [isUploadModalOpen])

  // Fetch all candidates and jobs for mapping
  useEffect(() => {
    fetchAllCandidates()
    fetchAllJobs()
  }, [])

  const fetchCVs = async () => {
    try {
      setIsLoadingCVs(true)
      setCvsError(null)

      const params: { search?: string } = {}
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim()
      }

      const response = await cvsService.getCVs(params)

      // Debug logging
      console.log('CVs API Response:', response)

      if (response.success && response.data) {
        // Handle different response structures
        let cvsArray: CV[] = []
        
        if (Array.isArray(response.data)) {
          // Direct array response
          cvsArray = response.data
        } else if (response.data.cvs && Array.isArray(response.data.cvs)) {
          // Nested structure: { data: { cvs: [...], pagination: {...} } }
          cvsArray = response.data.cvs
        } else if (typeof response.data === 'object' && 'cvs' in response.data) {
          // Another nested structure
          cvsArray = (response.data as any).cvs || []
        } else {
          // Try to extract array from data object
          const dataObj = response.data as any
          if (Array.isArray(dataObj)) {
            cvsArray = dataObj
          }
        }

        console.log('Parsed CVs Array:', cvsArray)
        setCvs(cvsArray)
      } else {
        console.warn('CVs response not successful or missing data:', response)
        setCvs([])
      }
    } catch (error: any) {
      console.error('Error fetching CVs:', error)
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      })
      setCvsError(error.response?.data?.error || error.message || 'Failed to load CVs')
      setCvs([])
    } finally {
      setIsLoadingCVs(false)
    }
  }

  const fetchAllCandidates = async () => {
    try {
      const response = await candidatesService.getCandidates({ limit: 1000 })
      if (response.success && response.data) {
        const candidatesArray = Array.isArray(response.data) 
          ? response.data 
          : response.data.candidates || []
        
        const map: Record<string, Candidate> = {}
        candidatesArray.forEach((candidate) => {
          if (candidate._id) {
            map[candidate._id] = candidate
          }
        })
        setCandidateMap(map)
      }
    } catch (error) {
      console.error('Error fetching candidates for mapping:', error)
    }
  }

  const fetchAllJobs = async () => {
    try {
      const response = await jobsService.getJobs({ limit: 1000 })
      if (response.success && response.data?.jobs) {
        const map: Record<string, Job> = {}
        response.data.jobs.forEach((job) => {
          if (job._id) {
            map[job._id] = job
          }
        })
        setJobMap(map)
      }
    } catch (error) {
      console.error('Error fetching jobs for mapping:', error)
    }
  }

  const fetchJobs = async () => {
    try {
      setIsLoadingJobs(true)
      const response = await jobsService.getJobs({ status: 'ACTIVE' })
      if (response.success && response.data?.jobs) {
        setJobs(response.data.jobs)
      }
    } catch (error) {
      console.error('Error fetching jobs:', error)
    } finally {
      setIsLoadingJobs(false)
    }
  }

  const fetchCandidates = async () => {
    try {
      setIsLoadingCandidates(true)
      const response = await candidatesService.getCandidates({ limit: 100 }) // Fetch up to 100 candidates
      if (response.success && response.data) {
        // Handle both array and paginated object responses
        if (Array.isArray(response.data)) {
          setCandidates(response.data)
        } else if (response.data.candidates) {
          setCandidates(response.data.candidates)
        } else {
          setCandidates([])
        }
      }
    } catch (error) {
      console.error('Error fetching candidates:', error)
      setCandidates([])
    } finally {
      setIsLoadingCandidates(false)
    }
  }

  const getStatusIcon = (status: string) => {
    const upperStatus = status.toUpperCase()
    switch (upperStatus) {
      case 'ANALYZED':
        return <FiCheckCircle style={{ width: '1rem', height: '1rem', color: '#10b981' }} />
      case 'ANALYZING':
        return <FiClock style={{ width: '1rem', height: '1rem', color: '#f59e0b' }} />
      case 'FAILED':
        return <FiXCircle style={{ width: '1rem', height: '1rem', color: '#ef4444' }} />
      case 'UPLOADED':
        return <FiClock style={{ width: '1rem', height: '1rem', color: '#6b7280' }} />
      default:
        return null
    }
  }

  const getStatusColor = (status: string) => {
    const upperStatus = status.toUpperCase()
    switch (upperStatus) {
      case 'ANALYZED':
        return { bg: '#ecfdf5', text: '#10b981' }
      case 'ANALYZING':
        return { bg: '#fffbeb', text: '#f59e0b' }
      case 'FAILED':
        return { bg: '#fee2e2', text: '#ef4444' }
      case 'UPLOADED':
        return { bg: '#f3f4f6', text: '#6b7280' }
      default:
        return { bg: '#f3f4f6', text: '#6b7280' }
    }
  }

  const formatStatus = (status: string) => {
    return status.charAt(0) + status.slice(1).toLowerCase()
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadError(null)

    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
    const allowedExtensions = ['.pdf', '.doc', '.docx']
    
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
    const isValidType = allowedTypes.includes(file.type) || allowedExtensions.includes(fileExtension)

    if (!isValidType) {
      setUploadError('Invalid file type. Only PDF and DOC/DOCX files are allowed.')
      setSelectedFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      return
    }

    // Validate file size (10MB max)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      setUploadError('File size exceeds 10MB limit.')
      setSelectedFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      return
    }

    setSelectedFile(file)
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedFile) {
      setUploadError('Please select a file to upload.')
      return
    }

    if (!candidateId.trim()) {
      setUploadError('Candidate ID is required.')
      return
    }

    setIsUploading(true)
    setUploadError(null)

    try {
      const response = await cvsService.uploadCV({
        file: selectedFile,
        candidateId: candidateId.trim(),
        jobId: jobId.trim() || undefined,
      })

      if (response.success) {
        // Reset form
        setSelectedFile(null)
        setCandidateId('')
        setJobId('')
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
        setIsUploadModalOpen(false)
        // Refresh CVs list
        fetchCVs()
        // Refresh candidate and job maps in case new ones were created
        fetchAllCandidates()
        fetchAllJobs()
      }
    } catch (error: any) {
      console.error('Error uploading CV:', error)
      const errorMessage = error.response?.data?.error || 'Failed to upload CV. Please try again.'
      setUploadError(errorMessage)
    } finally {
      setIsUploading(false)
    }
  }

  const handleCloseModal = () => {
    setIsUploadModalOpen(false)
    setSelectedFile(null)
    setCandidateId('')
    setJobId('')
    setUploadError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const handleAnalyze = async (cvId: string) => {
    if (!cvId) return

    setAnalyzingCVId(cvId)
    setActionError(null)

    try {
      const response = await cvsService.analyzeCV(cvId)
      if (response.success) {
        // Refresh CVs list to get updated status
        fetchCVs()
      }
    } catch (error: any) {
      console.error('Error analyzing CV:', error)
      setActionError(error.response?.data?.error || 'Failed to analyze CV')
    } finally {
      setAnalyzingCVId(null)
    }
  }

  const handleView = async (cvId: string) => {
    if (!cvId) return

    try {
      const response = await cvsService.getCVById(cvId)
      if (response.success) {
        setViewingCV(response.data)
        setIsViewModalOpen(true)
      }
    } catch (error: any) {
      console.error('Error fetching CV:', error)
      setActionError(error.response?.data?.error || 'Failed to load CV details')
    }
  }

  const handleDownload = async (cv: CV) => {
    if (!cv._id) return

    try {
      const blob = await cvsService.downloadCV(cv._id)
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = cv.fileName || 'cv.pdf'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error: any) {
      console.error('Error downloading CV:', error)
      setActionError(error.response?.data?.error || 'Failed to download CV')
    }
  }

  const handleDelete = async (cvId: string) => {
    if (!cvId) return

    // Confirm deletion
    if (!window.confirm('Are you sure you want to delete this CV? This action cannot be undone.')) {
      return
    }

    setDeletingCVId(cvId)
    setActionError(null)

    try {
      await cvsService.deleteCV(cvId)
      // Refresh CVs list
      fetchCVs()
    } catch (error: any) {
      console.error('Error deleting CV:', error)
      setActionError(error.response?.data?.error || 'Failed to delete CV')
    } finally {
      setDeletingCVId(null)
    }
  }

  const cardStyle: React.CSSProperties = {
    backgroundColor: '#ffffff',
    borderRadius: '0.5rem',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    padding: '1.5rem',
    marginBottom: '1rem',
    border: '1px solid #e5e7eb',
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#111827', marginBottom: '0.25rem' }}>
            CV Analysis
          </h1>
          <p style={{ fontSize: '1rem', color: '#6b7280' }}>
            Upload and analyze candidate CVs
          </p>
        </div>
        <button
          onClick={() => setIsUploadModalOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '0.75rem 1.5rem',
            backgroundColor: '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'background-color 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1d4ed8')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#2563eb')}
        >
          <FiUpload style={{ marginRight: '0.5rem', width: '1.25rem', height: '1.25rem' }} />
          Upload CV
        </button>
      </div>

      {/* Search */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ position: 'relative' }}>
          <FiSearch style={{
            position: 'absolute',
            left: '0.75rem',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '1.25rem',
            height: '1.25rem',
            color: '#9ca3af',
          }} />
          <input
            type="text"
            placeholder="Search CVs by candidate name, file name, or job title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem 0.75rem 0.75rem 2.75rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              outline: 'none',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#2563eb'
              e.target.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)'
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#d1d5db'
              e.target.style.boxShadow = 'none'
            }}
          />
        </div>
      </div>

      {/* Error Messages */}
      {cvsError && (
        <div style={{
          padding: '1rem',
          borderRadius: '0.5rem',
          backgroundColor: '#fee2e2',
          border: '1px solid #ef4444',
          color: '#991b1b',
          marginBottom: '1.5rem',
        }}>
          {cvsError}
        </div>
      )}
      {actionError && (
        <div style={{
          padding: '1rem',
          borderRadius: '0.5rem',
          backgroundColor: '#fee2e2',
          border: '1px solid #ef4444',
          color: '#991b1b',
          marginBottom: '1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <span>{actionError}</span>
          <button
            onClick={() => setActionError(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#991b1b',
              cursor: 'pointer',
              padding: '0.25rem',
            }}
          >
            <FiX style={{ width: '1rem', height: '1rem' }} />
          </button>
        </div>
      )}

      {/* Debug Info - Remove in production */}
      {process.env.NODE_ENV === 'development' && (
        <div style={{
          padding: '0.75rem',
          borderRadius: '0.5rem',
          backgroundColor: '#f3f4f6',
          border: '1px solid #d1d5db',
          marginBottom: '1rem',
          fontSize: '0.75rem',
          color: '#6b7280',
        }}>
          <strong>Debug:</strong> CVs loaded: {cvs.length} | Loading: {isLoadingCVs ? 'Yes' : 'No'} | Error: {cvsError || 'None'}
        </div>
      )}

      {/* CVs List */}
      <div>
        {isLoadingCVs ? (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '0.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
            padding: '3rem',
            textAlign: 'center',
          }}>
            <p style={{ fontSize: '1rem', color: '#6b7280' }}>Loading CVs...</p>
          </div>
        ) : cvs.length === 0 ? (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '0.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
            padding: '3rem',
            textAlign: 'center',
          }}>
            <FiFileText style={{ width: '3rem', height: '3rem', color: '#9ca3af', margin: '0 auto 1rem' }} />
            <p style={{ fontSize: '1rem', color: '#6b7280', marginBottom: '0.5rem' }}>
              No CVs found
            </p>
            <p style={{ fontSize: '0.875rem', color: '#9ca3af' }}>
              {searchQuery ? 'Try adjusting your search' : 'Upload a CV to start analysis'}
            </p>
          </div>
        ) : (
          cvs.map((cv) => {
            const statusColors = getStatusColor(cv.status)
            
            // Handle populated candidateId (object) or ID (string)
            let candidateName = 'Unknown Candidate'
            if (typeof cv.candidateId === 'object' && cv.candidateId !== null) {
              candidateName = cv.candidateId.name || 'Unknown Candidate'
            } else if (typeof cv.candidateId === 'string') {
              const candidate = candidateMap[cv.candidateId]
              candidateName = candidate?.name || 'Unknown Candidate'
            }
            
            // Handle populated jobId (object) or ID (string)
            let jobTitle = 'No Job Linked'
            if (cv.jobId) {
              if (typeof cv.jobId === 'object' && cv.jobId !== null) {
                jobTitle = `${cv.jobId.title} - ${cv.jobId.company}`
              } else if (typeof cv.jobId === 'string') {
                const job = jobMap[cv.jobId]
                jobTitle = job ? `${job.title} - ${job.company}` : 'No Job Linked'
              }
            }
            
            const uploadedDate = cv.uploadedAt || cv.createdAt

            return (
              <div key={cv._id} style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                  <div style={{ flex: 1, display: 'flex', gap: '1rem' }}>
                    <div style={{
                      width: '3rem',
                      height: '3rem',
                      borderRadius: '0.5rem',
                      backgroundColor: '#eff6ff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <FiFileText style={{ width: '1.5rem', height: '1.5rem', color: '#2563eb' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                        <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#111827' }}>
                          {candidateName}
                        </h3>
                        <span style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '9999px',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                          backgroundColor: statusColors.bg,
                          color: statusColors.text,
                        }}>
                          {getStatusIcon(cv.status)}
                          {formatStatus(cv.status)}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>
                        {cv.fileName}
                      </p>
                      <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                        For: <strong>{jobTitle}</strong> • {formatFileSize(cv.fileSize)} • {uploadedDate ? `Uploaded ${new Date(uploadedDate).toLocaleDateString()}` : 'Upload date unknown'}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {cv.matchScore !== undefined && (
                      <div style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '0.5rem',
                        backgroundColor: '#eff6ff',
                        color: '#2563eb',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                      }}>
                        {cv.matchScore}% Match
                      </div>
                    )}
                    {cv.status !== 'ANALYZING' && cv.status !== 'ANALYZED' && (
                      <button
                        onClick={() => cv._id && handleAnalyze(cv._id)}
                        disabled={analyzingCVId === cv._id}
                        style={{
                          padding: '0.5rem 1rem',
                          border: '1px solid #10b981',
                          borderRadius: '0.375rem',
                          backgroundColor: '#ffffff',
                          cursor: analyzingCVId === cv._id ? 'not-allowed' : 'pointer',
                          color: '#10b981',
                          fontSize: '0.875rem',
                          fontWeight: 500,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          opacity: analyzingCVId === cv._id ? 0.5 : 1,
                        }}
                        title="Analyze CV"
                      >
                        <FiPlay style={{ width: '1rem', height: '1rem' }} />
                        {analyzingCVId === cv._id ? 'Analyzing...' : 'Analyze'}
                      </button>
                    )}
                    <button
                      onClick={() => cv._id && handleView(cv._id)}
                      style={{
                        padding: '0.5rem',
                        border: '1px solid #d1d5db',
                        borderRadius: '0.375rem',
                        backgroundColor: '#ffffff',
                        cursor: 'pointer',
                        color: '#374151',
                      }}
                      title="View CV Details"
                    >
                      <FiEye style={{ width: '1.125rem', height: '1.125rem' }} />
                    </button>
                    <button
                      onClick={() => handleDownload(cv)}
                      style={{
                        padding: '0.5rem',
                        border: '1px solid #d1d5db',
                        borderRadius: '0.375rem',
                        backgroundColor: '#ffffff',
                        cursor: 'pointer',
                        color: '#374151',
                      }}
                      title="Download CV"
                    >
                      <FiDownload style={{ width: '1.125rem', height: '1.125rem' }} />
                    </button>
                    <button
                      onClick={() => cv._id && handleDelete(cv._id)}
                      disabled={deletingCVId === cv._id}
                      style={{
                        padding: '0.5rem',
                        border: '1px solid #fee2e2',
                        borderRadius: '0.375rem',
                        backgroundColor: '#ffffff',
                        cursor: deletingCVId === cv._id ? 'not-allowed' : 'pointer',
                        color: '#ef4444',
                        opacity: deletingCVId === cv._id ? 0.5 : 1,
                      }}
                      title="Delete CV"
                    >
                      <FiTrash2 style={{ width: '1.125rem', height: '1.125rem' }} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Upload CV Modal */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={handleCloseModal}
        title="Upload CV"
        size="md"
      >
        <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {uploadError && (
            <div style={{
              padding: '0.75rem',
              borderRadius: '0.5rem',
              backgroundColor: '#fee2e2',
              border: '1px solid #ef4444',
              color: '#991b1b',
              fontSize: '0.875rem',
            }}>
              {uploadError}
            </div>
          )}

          {/* File Upload */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
              CV File <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <div
              style={{
                border: `2px dashed ${selectedFile ? '#10b981' : '#d1d5db'}`,
                borderRadius: '0.5rem',
                padding: '2rem',
                textAlign: 'center',
                backgroundColor: selectedFile ? '#f0fdf4' : '#f9fafb',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                e.currentTarget.style.borderColor = '#2563eb'
                e.currentTarget.style.backgroundColor = '#eff6ff'
              }}
              onDragLeave={(e) => {
                e.currentTarget.style.borderColor = selectedFile ? '#10b981' : '#d1d5db'
                e.currentTarget.style.backgroundColor = selectedFile ? '#f0fdf4' : '#f9fafb'
              }}
              onDrop={(e) => {
                e.preventDefault()
                const file = e.dataTransfer.files[0]
                if (file) {
                  const fakeEvent = {
                    target: { files: [file] }
                  } as any
                  handleFileSelect(fakeEvent)
                }
                e.currentTarget.style.borderColor = selectedFile ? '#10b981' : '#d1d5db'
                e.currentTarget.style.backgroundColor = selectedFile ? '#f0fdf4' : '#f9fafb'
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
              />
              {selectedFile ? (
                <div>
                  <FiFileText style={{ width: '3rem', height: '3rem', color: '#10b981', margin: '0 auto 1rem' }} />
                  <p style={{ fontSize: '0.875rem', fontWeight: 500, color: '#111827', marginBottom: '0.25rem' }}>
                    {selectedFile.name}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                    {formatFileSize(selectedFile.size)}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedFile(null)
                      if (fileInputRef.current) {
                        fileInputRef.current.value = ''
                      }
                    }}
                    style={{
                      marginTop: '0.5rem',
                      padding: '0.25rem 0.5rem',
                      fontSize: '0.75rem',
                      color: '#ef4444',
                      backgroundColor: 'transparent',
                      border: '1px solid #fee2e2',
                      borderRadius: '0.25rem',
                      cursor: 'pointer',
                    }}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div>
                  <FiUpload style={{ width: '3rem', height: '3rem', color: '#9ca3af', margin: '0 auto 1rem' }} />
                  <p style={{ fontSize: '0.875rem', fontWeight: 500, color: '#111827', marginBottom: '0.25rem' }}>
                    Click to upload or drag and drop
                  </p>
                  <p style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                    PDF, DOC, or DOCX (Max 10MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Candidate Selection (Required) */}
          <div>
            <label htmlFor="candidateId" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
              Candidate <span style={{ color: '#ef4444' }}>*</span>
            </label>
            {isLoadingCandidates ? (
              <div style={{
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.5rem',
                backgroundColor: '#f9fafb',
                fontSize: '0.875rem',
                color: '#6b7280',
                textAlign: 'center',
              }}>
                Loading candidates...
              </div>
            ) : (
              <select
                id="candidateId"
                value={candidateId}
                onChange={(e) => {
                  setCandidateId(e.target.value)
                  setUploadError(null)
                }}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: `1px solid ${uploadError && !candidateId ? '#ef4444' : '#d1d5db'}`,
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#2563eb'
                  e.target.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = uploadError && !candidateId ? '#ef4444' : '#d1d5db'
                  e.target.style.boxShadow = 'none'
                }}
              >
                <option value="">Select a candidate</option>
                {candidates.map((candidate) => (
                  <option key={candidate._id} value={candidate._id}>
                    {candidate.name} - {candidate.email}
                  </option>
                ))}
              </select>
            )}
            {candidates.length === 0 && !isLoadingCandidates && (
              <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                No candidates found. Please create a candidate first.
              </p>
            )}
            {candidates.length > 0 && !isLoadingCandidates && (
              <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                Select a candidate from the list. If you don't see the candidate, create one first.
              </p>
            )}
          </div>

          {/* Job Selection (Optional) */}
          <div>
            <label htmlFor="jobId" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
              Job (Optional)
            </label>
            {isLoadingJobs ? (
              <div style={{
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.5rem',
                backgroundColor: '#f9fafb',
                fontSize: '0.875rem',
                color: '#6b7280',
                textAlign: 'center',
              }}>
                Loading jobs...
              </div>
            ) : (
              <select
                id="jobId"
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#2563eb'
                  e.target.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#d1d5db'
                  e.target.style.boxShadow = 'none'
                }}
              >
                <option value="">Select a job (optional)</option>
                {jobs.map((job) => (
                  <option key={job._id} value={job._id}>
                    {job.title} - {job.company} ({job.location})
                  </option>
                ))}
              </select>
            )}
            {jobs.length === 0 && !isLoadingJobs && (
              <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                No active jobs found. You can still upload the CV without selecting a job.
              </p>
            )}
          </div>

          {isUploading && (
            <div style={{
              padding: '0.75rem',
              borderRadius: '0.5rem',
              backgroundColor: '#eff6ff',
              border: '1px solid #2563eb',
              color: '#1e40af',
              fontSize: '0.875rem',
              textAlign: 'center',
            }}>
              Uploading CV...
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button
              type="button"
              onClick={handleCloseModal}
              disabled={isUploading}
              style={{
                padding: '0.75rem 1.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                backgroundColor: '#ffffff',
                color: '#374151',
                cursor: isUploading ? 'not-allowed' : 'pointer',
                opacity: isUploading ? 0.5 : 1,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedFile || isUploading}
              style={{
                padding: '0.75rem 1.5rem',
                border: 'none',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                backgroundColor: (!selectedFile || isUploading) ? '#9ca3af' : '#2563eb',
                color: '#ffffff',
                cursor: (!selectedFile || isUploading) ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.2s',
              }}
              onMouseEnter={(e) => {
                if (selectedFile && !isUploading) {
                  e.currentTarget.style.backgroundColor = '#1d4ed8'
                }
              }}
              onMouseLeave={(e) => {
                if (selectedFile && !isUploading) {
                  e.currentTarget.style.backgroundColor = '#2563eb'
                }
              }}
            >
              {isUploading ? 'Uploading...' : 'Upload CV'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View CV Modal */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false)
          setViewingCV(null)
        }}
        title="CV Details"
        size="lg"
      >
        {viewingCV && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                  File Name
                </h4>
                <p style={{ fontSize: '1rem', color: '#111827', fontWeight: 500 }}>
                  {viewingCV.fileName}
                </p>
              </div>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                  File Size
                </h4>
                <p style={{ fontSize: '1rem', color: '#111827', fontWeight: 500 }}>
                  {formatFileSize(viewingCV.fileSize)}
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                  Status
                </h4>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  backgroundColor: getStatusColor(viewingCV.status).bg,
                  color: getStatusColor(viewingCV.status).text,
                }}>
                  {getStatusIcon(viewingCV.status)}
                  {formatStatus(viewingCV.status)}
                </span>
              </div>
              {viewingCV.matchScore !== undefined && (
                <div>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                    Match Score
                  </h4>
                  <p style={{ fontSize: '1rem', color: '#111827', fontWeight: 500 }}>
                    {viewingCV.matchScore}%
                  </p>
                </div>
              )}
            </div>

            <div>
              <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                Candidate
              </h4>
              <p style={{ fontSize: '1rem', color: '#111827', fontWeight: 500 }}>
                {typeof viewingCV.candidateId === 'object' && viewingCV.candidateId !== null
                  ? `${viewingCV.candidateId.name} (${viewingCV.candidateId.email})`
                  : 'Unknown Candidate'}
              </p>
            </div>

            {viewingCV.jobId && (
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                  Job
                </h4>
                <p style={{ fontSize: '1rem', color: '#111827', fontWeight: 500 }}>
                  {typeof viewingCV.jobId === 'object' && viewingCV.jobId !== null
                    ? `${viewingCV.jobId.title} - ${viewingCV.jobId.company}`
                    : 'No Job Linked'}
                </p>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              {viewingCV.uploadedAt && (
                <div>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                    Uploaded At
                  </h4>
                  <p style={{ fontSize: '0.875rem', color: '#111827' }}>
                    {new Date(viewingCV.uploadedAt).toLocaleString()}
                  </p>
                </div>
              )}
              {viewingCV.analyzedAt && (
                <div>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                    Analyzed At
                  </h4>
                  <p style={{ fontSize: '0.875rem', color: '#111827' }}>
                    {new Date(viewingCV.analyzedAt).toLocaleString()}
                  </p>
                </div>
              )}
            </div>

            {viewingCV.analysisData && (
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.5rem' }}>
                  Analysis Data
                </h4>
                <div style={{
                  padding: '1rem',
                  backgroundColor: '#f9fafb',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  color: '#111827',
                  maxHeight: '300px',
                  overflowY: 'auto',
                }}>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {JSON.stringify(viewingCV.analysisData, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
              <button
                onClick={() => handleDownload(viewingCV)}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  backgroundColor: '#ffffff',
                  color: '#374151',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <FiDownload style={{ width: '1rem', height: '1rem' }} />
                Download
              </button>
              {viewingCV.status !== 'ANALYZING' && viewingCV.status !== 'ANALYZED' && viewingCV._id && (
                <button
                  onClick={() => {
                    handleAnalyze(viewingCV._id!)
                    setIsViewModalOpen(false)
                  }}
                  disabled={analyzingCVId === viewingCV._id}
                  style={{
                    padding: '0.75rem 1.5rem',
                    border: '1px solid #10b981',
                    borderRadius: '0.5rem',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    backgroundColor: '#ffffff',
                    color: '#10b981',
                    cursor: analyzingCVId === viewingCV._id ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    opacity: analyzingCVId === viewingCV._id ? 0.5 : 1,
                  }}
                >
                  <FiPlay style={{ width: '1rem', height: '1rem' }} />
                  {analyzingCVId === viewingCV._id ? 'Analyzing...' : 'Analyze'}
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default CVs

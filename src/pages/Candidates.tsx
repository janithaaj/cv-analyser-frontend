import { useState, useEffect, useRef } from 'react'
import { FiPlus, FiSearch, FiFilter, FiStar, FiMail, FiPhone, FiMapPin, FiBriefcase, FiAward, FiUser, FiX, FiChevronLeft, FiChevronRight, FiDownload, FiFile } from 'react-icons/fi'
import Modal from '../components/Modal'
import { candidatesService } from '../services/candidates.service'
import { jobsService } from '../services/jobs.service'
import { cvsService } from '../services/cvs.service'
import type { CreateCandidateData, Candidate } from '../services/candidates.service'
import type { Job } from '../services/jobs.service'
import type { CV } from '../services/cvs.service'

const Candidates = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('')
  const [filterJobId, setFilterJobId] = useState<string>('')
  const [sortBy, setSortBy] = useState('rank')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null)
  const [candidateCVs, setCandidateCVs] = useState<CV[]>([])
  const [isLoadingCVs, setIsLoadingCVs] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [isJobsLoading, setIsJobsLoading] = useState(false)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 })
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null)
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(null)
  const [formData, setFormData] = useState<CreateCandidateData>({
    name: '',
    email: '',
    phone: '',
    location: '',
    experience: '',
    skills: [],
    jobId: '',
  })
  const [skillInput, setSkillInput] = useState('')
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

  // Fetch candidates from API
  useEffect(() => {
    fetchCandidates()
  }, [debouncedSearch, filterStatus, filterJobId, pagination.page, pagination.limit])

  // Fetch all jobs for filter dropdown
  useEffect(() => {
    jobsService.getJobs({ status: 'ACTIVE' })
      .then((response) => {
        if (response.success && response.data?.jobs) {
          setJobs(response.data.jobs)
        }
      })
      .catch((error) => {
        console.error('Error fetching jobs:', error)
      })
  }, [])

  const fetchCandidates = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const params: {
        jobId?: string
        status?: string
        search?: string
        page?: number
        limit?: number
      } = {
        page: pagination.page,
        limit: pagination.limit,
      }

      if (filterStatus && filterStatus.trim()) {
        params.status = filterStatus
      }

      if (filterJobId && filterJobId.trim()) {
        params.jobId = filterJobId
      }

      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim()
      }

      const response = await candidatesService.getCandidates(params)

      if (response.success && response.data) {
        // Handle both array and object with pagination
        if (Array.isArray(response.data)) {
          setCandidates(response.data)
        } else if (response.data.candidates) {
          setCandidates(response.data.candidates)
          if (response.data.pagination) {
            setPagination((prev) => ({
              ...prev,
              ...response.data.pagination,
            }))
          }
        } else {
          setCandidates([])
        }
      } else {
        setCandidates([])
      }
    } catch (err: any) {
      console.error('Error fetching candidates:', err)
      setError(err.response?.data?.error || 'Failed to load candidates')
      setCandidates([])
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    const upperStatus = status.toUpperCase()
    switch (upperStatus) {
      case 'SHORTLISTED':
        return { bg: '#eff6ff', text: '#2563eb' }
      case 'INTERVIEWED':
        return { bg: '#f0fdf4', text: '#16a34a' }
      case 'NEW':
        return { bg: '#fef3c7', text: '#d97706' }
      case 'OFFERED':
        return { bg: '#dbeafe', text: '#1e40af' }
      case 'HIRED':
        return { bg: '#dcfce7', text: '#166534' }
      case 'REJECTED':
        return { bg: '#fee2e2', text: '#dc2626' }
      default:
        return { bg: '#f3f4f6', text: '#6b7280' }
    }
  }

  const getScoreColor = (score?: number) => {
    if (!score) return '#6b7280'
    if (score >= 90) return '#10b981'
    if (score >= 80) return '#2563eb'
    if (score >= 70) return '#f59e0b'
    return '#ef4444'
  }

  const sortedCandidates = [...candidates].sort((a, b) => {
    if (sortBy === 'rank') {
      const scoreA = a.matchScore || 0
      const scoreB = b.matchScore || 0
      return scoreB - scoreA
    }
    if (sortBy === 'name') return a.name.localeCompare(b.name)
    return 0
  })

  const formatStatus = (status: string) => {
    return status.charAt(0) + status.slice(1).toLowerCase().replace('_', ' ')
  }

  const cardStyle: React.CSSProperties = {
    backgroundColor: '#ffffff',
    borderRadius: '0.5rem',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    padding: '1.5rem',
    marginBottom: '1rem',
    border: '1px solid #e5e7eb',
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setFormError(null)
  }

  const handleAddSkill = () => {
    if (skillInput.trim() && !formData.skills?.includes(skillInput.trim())) {
      setFormData((prev) => ({
        ...prev,
        skills: [...(prev.skills || []), skillInput.trim()],
      }))
      setSkillInput('')
    }
  }

  const handleRemoveSkill = (skill: string) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills?.filter((s) => s !== skill) || [],
    }))
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setFormData({
      name: '',
      email: '',
      phone: '',
      location: '',
      experience: '',
      skills: [],
      jobId: '',
    })
    setSkillInput('')
    setFormError(null)
  }

  const handleViewProfile = async (candidate: Candidate) => {
    setSelectedCandidate(candidate)
    setIsProfileModalOpen(true)
    setIsLoadingCVs(true)
    
    try {
      if (candidate._id) {
        const response = await candidatesService.getCandidateCVs(candidate._id)
        if (response.success && Array.isArray(response.data)) {
          setCandidateCVs(response.data)
        }
      }
    } catch (error) {
      console.error('Error fetching candidate CVs:', error)
      setCandidateCVs([])
    } finally {
      setIsLoadingCVs(false)
    }
  }

  const handleCloseProfileModal = () => {
    setIsProfileModalOpen(false)
    setSelectedCandidate(null)
    setCandidateCVs([])
  }

  const handleContact = (candidate: Candidate) => {
    if (!candidate.phone) {
      alert('Phone number not available for this candidate')
      return
    }

    // Format phone number (remove spaces, dashes, parentheses)
    const phoneNumber = candidate.phone.replace(/[\s\-\(\)]/g, '')
    
    // Create WhatsApp Web URL with pre-filled message
    const message = encodeURIComponent(
      `Hello ${candidate.name},\n\nI hope this message finds you well. We are interested in discussing potential opportunities with you.\n\nBest regards`
    )
    
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${message}`
    
    // Open WhatsApp Web in a new tab
    window.open(whatsappUrl, '_blank')
  }

  const handleStatusChange = async (candidateId: string, newStatus: string) => {
    if (!candidateId || !newStatus) return

    setUpdatingStatusId(candidateId)
    setStatusUpdateError(null)

    try {
      const response = await candidatesService.updateCandidate(candidateId, { 
        status: newStatus as Candidate['status']
      })
      if (response.success) {
        // Refresh candidates list to show updated status
        fetchCandidates()
      }
    } catch (error: any) {
      console.error('Error updating candidate status:', error)
      setStatusUpdateError(error.response?.data?.error || 'Failed to update status')
    } finally {
      setUpdatingStatusId(null)
    }
  }

  const handleDownloadCV = async (cvId: string, fileName: string) => {
    try {
      const blob = await cvsService.downloadCV(cvId)
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading CV:', error)
      alert('Failed to download CV')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setIsSubmitting(true)

    try {
      // Clean up the data - only send fields with values (matching API spec)
      const payload: CreateCandidateData = {
        name: formData.name.trim(),
        email: formData.email.trim(),
      }

      // Add optional fields only if they have values
      if (formData.phone && formData.phone.trim()) {
        payload.phone = formData.phone.trim()
      }
      if (formData.location && formData.location.trim()) {
        payload.location = formData.location.trim()
      }
      if (formData.jobId && formData.jobId.trim()) {
        payload.jobId = formData.jobId.trim()
      }
      if (formData.experience && formData.experience.trim()) {
        payload.experience = formData.experience.trim()
      }
      if (formData.skills && formData.skills.length > 0) {
        payload.skills = formData.skills
      }

      const response = await candidatesService.createCandidate(payload)
      if (response.success) {
        handleCloseModal()
        // Refresh candidates list
        fetchCandidates()
      }
    } catch (error: any) {
      setFormError(error.response?.data?.error || 'Failed to create candidate')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#111827', marginBottom: '0.25rem' }}>
            Candidates
          </h1>
          <p style={{ fontSize: '1rem', color: '#6b7280' }}>
            View and manage ranked candidates
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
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
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#1d4ed8'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#2563eb'
          }}
        >
          <FiPlus style={{ width: '1.25rem', height: '1.25rem' }} />
          Add Candidate
        </button>
      </div>

      {/* Search and Filters */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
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
            placeholder="Search candidates..."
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
        <div style={{ position: 'relative' }}>
          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value)
              setPagination((prev) => ({ ...prev, page: 1 }))
            }}
            style={{
              padding: '0.75rem 2.5rem 0.75rem 1rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              backgroundColor: '#ffffff',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="">All Status</option>
            <option value="NEW">New</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="INTERVIEWED">Interviewed</option>
            <option value="OFFERED">Offered</option>
            <option value="HIRED">Hired</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <FiFilter style={{
            position: 'absolute',
            right: '0.75rem',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '1rem',
            height: '1rem',
            color: '#6b7280',
            pointerEvents: 'none',
          }} />
        </div>
        <div style={{ position: 'relative' }}>
          <select
            value={filterJobId}
            onChange={(e) => {
              setFilterJobId(e.target.value)
              setPagination((prev) => ({ ...prev, page: 1 }))
            }}
            style={{
              padding: '0.75rem 2.5rem 0.75rem 1rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              backgroundColor: '#ffffff',
              cursor: 'pointer',
              outline: 'none',
              minWidth: '200px',
            }}
          >
            <option value="">All Jobs</option>
            {jobs.map((job) => (
              <option key={job._id} value={job._id}>
                {job.title} - {job.company}
              </option>
            ))}
          </select>
        </div>
        <div style={{ position: 'relative' }}>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              padding: '0.75rem 2.5rem 0.75rem 1rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              backgroundColor: '#ffffff',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="rank">Sort by Rank</option>
            <option value="name">Sort by Name</option>
          </select>
        </div>
      </div>

      {/* Error Messages */}
      {error && (
        <div style={{
          padding: '1rem',
          borderRadius: '0.5rem',
          backgroundColor: '#fee2e2',
          border: '1px solid #ef4444',
          color: '#991b1b',
          marginBottom: '1.5rem',
        }}>
          {error}
        </div>
      )}
      {statusUpdateError && (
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
          <span>{statusUpdateError}</span>
          <button
            onClick={() => setStatusUpdateError(null)}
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

      {/* Candidates List */}
      <div>
        {isLoading ? (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '0.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
            padding: '3rem',
            textAlign: 'center',
          }}>
            <p style={{ fontSize: '1rem', color: '#6b7280' }}>Loading candidates...</p>
          </div>
        ) : sortedCandidates.length === 0 ? (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '0.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
            padding: '3rem',
            textAlign: 'center',
          }}>
            <FiUser style={{ width: '3rem', height: '3rem', color: '#9ca3af', margin: '0 auto 1rem' }} />
            <p style={{ fontSize: '1rem', color: '#6b7280', marginBottom: '0.5rem' }}>
              No candidates found
            </p>
            <p style={{ fontSize: '0.875rem', color: '#9ca3af' }}>
              {searchQuery || filterStatus || filterJobId ? 'Try adjusting your filters' : 'Create a candidate or upload and analyze CVs to see ranked candidates'}
            </p>
          </div>
        ) : (
          <>
            {sortedCandidates.map((candidate) => {
              const statusColors = getStatusColor(candidate.status)
              const scoreColor = getScoreColor(candidate.matchScore)
              return (
                <div key={candidate._id} style={cardStyle}>
                  <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1rem' }}>
                    <div style={{
                      width: '4rem',
                      height: '4rem',
                      borderRadius: '50%',
                      backgroundColor: '#eff6ff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <FiUser style={{ width: '2rem', height: '2rem', color: '#2563eb' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                        <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#111827' }}>
                          {candidate.name}
                        </h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span style={{
                            padding: '0.25rem 0.75rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 500,
                            backgroundColor: statusColors.bg,
                            color: statusColors.text,
                          }}>
                            {formatStatus(candidate.status)}
                          </span>
                          <select
                            value={candidate.status}
                            onChange={(e) => candidate._id && handleStatusChange(candidate._id, e.target.value)}
                            disabled={updatingStatusId === candidate._id}
                            style={{
                              padding: '0.25rem 0.5rem',
                              border: '1px solid #d1d5db',
                              borderRadius: '0.375rem',
                              fontSize: '0.75rem',
                              backgroundColor: '#ffffff',
                              color: '#374151',
                              cursor: updatingStatusId === candidate._id ? 'not-allowed' : 'pointer',
                              outline: 'none',
                              opacity: updatingStatusId === candidate._id ? 0.5 : 1,
                            }}
                            onFocus={(e) => {
                              if (updatingStatusId !== candidate._id) {
                                e.target.style.borderColor = '#2563eb'
                                e.target.style.boxShadow = '0 0 0 2px rgba(37, 99, 235, 0.1)'
                              }
                            }}
                            onBlur={(e) => {
                              e.target.style.borderColor = '#d1d5db'
                              e.target.style.boxShadow = 'none'
                            }}
                          >
                            <option value="NEW">New</option>
                            <option value="SHORTLISTED">Shortlisted</option>
                            <option value="INTERVIEWED">Interviewed</option>
                            <option value="OFFERED">Offered</option>
                            <option value="HIRED">Hired</option>
                            <option value="REJECTED">Rejected</option>
                          </select>
                        </div>
                        {candidate.matchScore !== undefined && (
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '9999px',
                            backgroundColor: '#f0fdf4',
                            color: scoreColor,
                            fontSize: '0.875rem',
                            fontWeight: 600,
                          }}>
                            <FiStar style={{ width: '0.875rem', height: '0.875rem', fill: scoreColor }} />
                            {candidate.matchScore}% Match
                          </div>
                        )}
                      </div>
                      {candidate.experience && (
                        <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.75rem' }}>
                          {candidate.experience} experience
                        </p>
                      )}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.75rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <FiMail style={{ width: '1rem', height: '1rem' }} />
                          {candidate.email}
                        </span>
                        {candidate.phone && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <FiPhone style={{ width: '1rem', height: '1rem' }} />
                            {candidate.phone}
                          </span>
                        )}
                        {candidate.location && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <FiMapPin style={{ width: '1rem', height: '1rem' }} />
                            {candidate.location}
                          </span>
                        )}
                      </div>
                      {candidate.skills && candidate.skills.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {candidate.skills.map((skill, index) => (
                            <span
                              key={index}
                              style={{
                                padding: '0.25rem 0.75rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                backgroundColor: '#f3f4f6',
                                color: '#374151',
                              }}
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '1rem',
                    borderTop: '1px solid #e5e7eb',
                  }}>
                    {candidate.lastContact && (
                      <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                        Last contact: {new Date(candidate.lastContact).toLocaleDateString()}
                      </span>
                    )}
                    {!candidate.lastContact && candidate.createdAt && (
                      <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                        Created: {new Date(candidate.createdAt).toLocaleDateString()}
                      </span>
                    )}
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleViewProfile(candidate)}
                        style={{
                          padding: '0.5rem 1rem',
                          border: '1px solid #d1d5db',
                          borderRadius: '0.375rem',
                          backgroundColor: '#ffffff',
                          cursor: 'pointer',
                          color: '#374151',
                          fontSize: '0.875rem',
                          fontWeight: 500,
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#f9fafb'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = '#ffffff'
                        }}
                      >
                        View Profile
                      </button>
                      <button
                        onClick={() => handleContact(candidate)}
                        style={{
                          padding: '0.5rem 1rem',
                          border: 'none',
                          borderRadius: '0.375rem',
                          backgroundColor: '#2563eb',
                          cursor: 'pointer',
                          color: '#ffffff',
                          fontSize: '0.875rem',
                          fontWeight: 500,
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#1d4ed8'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = '#2563eb'
                        }}
                      >
                        Contact
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}

            {/* Pagination */}
            {pagination.pages && pagination.pages > 1 && (
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '1rem',
                marginTop: '2rem',
              }}>
                <button
                  onClick={() => setPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                  disabled={pagination.page === 1}
                  style={{
                    padding: '0.5rem 1rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    backgroundColor: pagination.page === 1 ? '#f3f4f6' : '#ffffff',
                    color: pagination.page === 1 ? '#9ca3af' : '#374151',
                    cursor: pagination.page === 1 ? 'not-allowed' : 'pointer',
                    fontSize: '0.875rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <FiChevronLeft style={{ width: '1rem', height: '1rem' }} />
                  Previous
                </button>
                <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  Page {pagination.page} of {pagination.pages}
                </span>
                <button
                  onClick={() => setPagination((prev) => ({ ...prev, page: Math.min(prev.pages || 1, prev.page + 1) }))}
                  disabled={pagination.page >= (pagination.pages || 1)}
                  style={{
                    padding: '0.5rem 1rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    backgroundColor: pagination.page >= (pagination.pages || 1) ? '#f3f4f6' : '#ffffff',
                    color: pagination.page >= (pagination.pages || 1) ? '#9ca3af' : '#374151',
                    cursor: pagination.page >= (pagination.pages || 1) ? 'not-allowed' : 'pointer',
                    fontSize: '0.875rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  Next
                  <FiChevronRight style={{ width: '1rem', height: '1rem' }} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Candidate Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title="Create Candidate"
        size="lg"
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {formError && (
            <div style={{
              padding: '0.75rem',
              borderRadius: '0.5rem',
              backgroundColor: '#fee2e2',
              border: '1px solid #ef4444',
              color: '#991b1b',
              fontSize: '0.875rem',
            }}>
              {formError}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label htmlFor="name" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
                Name <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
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
                  e.target.style.borderColor = formError && !formData.name ? '#ef4444' : '#d1d5db'
                  e.target.style.boxShadow = 'none'
                }}
              />
            </div>

            <div>
              <label htmlFor="email" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
                Email <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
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
                  e.target.style.borderColor = formError && !formData.email ? '#ef4444' : '#d1d5db'
                  e.target.style.boxShadow = 'none'
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label htmlFor="phone" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
                Phone
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="e.g., +1 (555) 123-4567"
                style={{
                  width: '100%',
                  padding: '0.75rem',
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

            <div>
              <label htmlFor="location" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
                Location
              </label>
              <input
                type="text"
                id="location"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                placeholder="e.g., San Francisco, CA"
                style={{
                  width: '100%',
                  padding: '0.75rem',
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

          <div>
            <label htmlFor="experience" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
              Experience
            </label>
            <input
              type="text"
              id="experience"
              name="experience"
              value={formData.experience}
              onChange={handleInputChange}
              placeholder="e.g., 5 years"
              style={{
                width: '100%',
                padding: '0.75rem',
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

          <div>
            <label htmlFor="skills" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
              Skills
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <input
                type="text"
                id="skills"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddSkill()
                  }
                }}
                placeholder="Add a skill and press Enter"
                style={{
                  flex: 1,
                  padding: '0.75rem',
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
              <button
                type="button"
                onClick={handleAddSkill}
                style={{
                  padding: '0.75rem 1rem',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#1d4ed8'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#2563eb'
                }}
              >
                Add
              </button>
            </div>
            {formData.skills && formData.skills.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {formData.skills.map((skill) => (
                  <span
                    key={skill}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.25rem 0.75rem',
                      backgroundColor: '#e0f2fe',
                      color: '#2563eb',
                      borderRadius: '0.375rem',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                    }}
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#2563eb',
                        cursor: 'pointer',
                        padding: 0,
                        marginLeft: '0.25rem',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = '#1d4ed8'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = '#2563eb'
                      }}
                    >
                      <FiX style={{ width: '0.875rem', height: '0.875rem' }} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="jobId" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
              Job (Optional)
            </label>
            <select
              id="jobId"
              name="jobId"
              value={formData.jobId}
              onChange={handleInputChange}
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
              disabled={isJobsLoading}
            >
              <option value="">{isJobsLoading ? 'Loading jobs...' : 'Select a job (optional)'}</option>
              {jobs.map((job) => (
                <option key={job._id} value={job._id}>
                  {job.title} - {job.company} ({job.location})
                </option>
              ))}
            </select>
            {isJobsLoading && (
              <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                Fetching available jobs...
              </p>
            )}
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
            <button
              type="button"
              onClick={handleCloseModal}
              disabled={isSubmitting}
              style={{
                padding: '0.75rem 1.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                backgroundColor: '#ffffff',
                color: '#374151',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
              }}
              onMouseEnter={(e) => {
                if (!isSubmitting) {
                  e.currentTarget.style.backgroundColor = '#f9fafb'
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#ffffff'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                padding: '0.75rem 1.5rem',
                border: 'none',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                backgroundColor: isSubmitting ? '#9ca3af' : '#2563eb',
                color: '#ffffff',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
              }}
              onMouseEnter={(e) => {
                if (!isSubmitting) {
                  e.currentTarget.style.backgroundColor = '#1d4ed8'
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = isSubmitting ? '#9ca3af' : '#2563eb'
              }}
            >
              {isSubmitting ? 'Creating...' : 'Create Candidate'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Profile View Modal */}
      <Modal
        isOpen={isProfileModalOpen}
        onClose={handleCloseProfileModal}
        title={selectedCandidate ? `${selectedCandidate.name}'s Profile` : 'Candidate Profile'}
        size="lg"
      >
        {selectedCandidate && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Basic Information */}
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#111827', marginBottom: '1rem' }}>
                Basic Information
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <p style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Name</p>
                  <p style={{ fontSize: '0.875rem', color: '#111827', fontWeight: 500 }}>{selectedCandidate.name}</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Email</p>
                  <p style={{ fontSize: '0.875rem', color: '#111827', fontWeight: 500 }}>{selectedCandidate.email}</p>
                </div>
                {selectedCandidate.phone && (
                  <div>
                    <p style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Phone</p>
                    <p style={{ fontSize: '0.875rem', color: '#111827', fontWeight: 500 }}>{selectedCandidate.phone}</p>
                  </div>
                )}
                {selectedCandidate.location && (
                  <div>
                    <p style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Location</p>
                    <p style={{ fontSize: '0.875rem', color: '#111827', fontWeight: 500 }}>{selectedCandidate.location}</p>
                  </div>
                )}
                {selectedCandidate.experience && (
                  <div>
                    <p style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Experience</p>
                    <p style={{ fontSize: '0.875rem', color: '#111827', fontWeight: 500 }}>{selectedCandidate.experience}</p>
                  </div>
                )}
                <div>
                  <p style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Status</p>
                  <span style={{
                    padding: '0.25rem 0.75rem',
                    borderRadius: '9999px',
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    backgroundColor: getStatusColor(selectedCandidate.status).bg,
                    color: getStatusColor(selectedCandidate.status).text,
                    display: 'inline-block',
                  }}>
                    {formatStatus(selectedCandidate.status)}
                  </span>
                </div>
                {selectedCandidate.matchScore !== undefined && (
                  <div>
                    <p style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Match Score</p>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                    }}>
                      <FiStar style={{ width: '0.875rem', height: '0.875rem', fill: getScoreColor(selectedCandidate.matchScore), color: getScoreColor(selectedCandidate.matchScore) }} />
                      <p style={{ fontSize: '0.875rem', color: getScoreColor(selectedCandidate.matchScore), fontWeight: 600 }}>
                        {selectedCandidate.matchScore}%
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Skills */}
            {selectedCandidate.skills && selectedCandidate.skills.length > 0 && (
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#111827', marginBottom: '1rem' }}>
                  Skills
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {selectedCandidate.skills.map((skill, index) => (
                    <span
                      key={index}
                      style={{
                        padding: '0.375rem 0.75rem',
                        borderRadius: '9999px',
                        fontSize: '0.875rem',
                        backgroundColor: '#e0f2fe',
                        color: '#2563eb',
                        fontWeight: 500,
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* CVs */}
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#111827', marginBottom: '1rem' }}>
                CVs ({isLoadingCVs ? 'Loading...' : candidateCVs.length})
              </h3>
              {isLoadingCVs ? (
                <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>Loading CVs...</p>
              ) : candidateCVs.length === 0 ? (
                <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>No CVs uploaded for this candidate</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {candidateCVs.map((cv) => (
                    <div
                      key={cv._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.75rem',
                        border: '1px solid #e5e7eb',
                        borderRadius: '0.5rem',
                        backgroundColor: '#f9fafb',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <FiFile style={{ width: '1.25rem', height: '1.25rem', color: '#6b7280' }} />
                        <div>
                          <p style={{ fontSize: '0.875rem', fontWeight: 500, color: '#111827', marginBottom: '0.25rem' }}>
                            {cv.fileName}
                          </p>
                          <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', color: '#6b7280' }}>
                            <span>Status: {cv.status}</span>
                            {cv.matchScore !== undefined && (
                              <span>Match: {cv.matchScore}%</span>
                            )}
                            {cv.analyzedAt && (
                              <span>Analyzed: {new Date(cv.analyzedAt).toLocaleDateString()}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      {cv._id && (
                        <button
                          onClick={() => handleDownloadCV(cv._id!, cv.fileName)}
                          style={{
                            padding: '0.5rem 1rem',
                            border: '1px solid #d1d5db',
                            borderRadius: '0.375rem',
                            backgroundColor: '#ffffff',
                            cursor: 'pointer',
                            color: '#374151',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#f9fafb'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = '#ffffff'
                          }}
                        >
                          <FiDownload style={{ width: '1rem', height: '1rem' }} />
                          Download
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Contact Actions */}
            <div style={{
              paddingTop: '1rem',
              borderTop: '1px solid #e5e7eb',
              display: 'flex',
              gap: '1rem',
              justifyContent: 'flex-end',
            }}>
              {selectedCandidate.phone && (
                <button
                  onClick={() => handleContact(selectedCandidate)}
                  style={{
                    padding: '0.75rem 1.5rem',
                    border: 'none',
                    borderRadius: '0.5rem',
                    backgroundColor: '#25D366',
                    cursor: 'pointer',
                    color: '#ffffff',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#20BA5A'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#25D366'
                  }}
                >
                  <FiPhone style={{ width: '1rem', height: '1rem' }} />
                  Contact via WhatsApp
                </button>
              )}
              <button
                onClick={handleCloseProfileModal}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                  color: '#374151',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f9fafb'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#ffffff'
                }}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default Candidates

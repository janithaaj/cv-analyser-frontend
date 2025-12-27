import { useState, useEffect, useRef } from 'react'
import { FiPlus, FiCalendar, FiClock, FiUser, FiMapPin, FiPhone, FiEdit, FiTrash2, FiCheckCircle, FiXCircle, FiEye, FiSearch, FiFilter, FiX, FiExternalLink } from 'react-icons/fi'
import Modal from '../components/Modal'
import InterviewCalendar from '../components/InterviewCalendar'
import { interviewsService } from '../services/interviews.service'
import { candidatesService } from '../services/candidates.service'
import { jobsService } from '../services/jobs.service'
import { googleCalendarService } from '../services/googleCalendar.service'
import { STORAGE_KEYS } from '../utils/constants'
import type { Interview, CreateInterviewData } from '../services/interviews.service'
import type { Candidate } from '../services/candidates.service'
import type { Job } from '../services/jobs.service'

const Interviews = () => {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [editingInterviewId, setEditingInterviewId] = useState<string | null>(null)
  const [viewingInterview, setViewingInterview] = useState<Interview | null>(null)
  const [isSyncingToGoogle, setIsSyncingToGoogle] = useState<string | null>(null)
  const [googleCalendarError, setGoogleCalendarError] = useState<string | null>(null)
  
  // Dropdown data
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(false)
  const [isLoadingJobs, setIsLoadingJobs] = useState(false)
  
  // Form state
  const [formData, setFormData] = useState<CreateInterviewData>({
    candidateId: '',
    jobId: '',
    interviewerId: '',
    date: '',
    time: '',
    duration: 60,
    type: 'VIDEO_CALL',
    location: '',
    status: 'SCHEDULED',
    notes: '',
  })

  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Get current user for interviewerId
  useEffect(() => {
    const userStr = localStorage.getItem(STORAGE_KEYS.USER)
    if (userStr) {
      try {
        const user = JSON.parse(userStr)
        if (user._id) {
          setFormData((prev) => ({ ...prev, interviewerId: user._id }))
        }
      } catch (error) {
        console.error('Error parsing user:', error)
      }
    }
  }, [])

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

  // Fetch interviews from API
  useEffect(() => {
    fetchInterviews()
  }, [filterStatus, debouncedSearch])

  // Fetch candidates and jobs for dropdowns
  useEffect(() => {
    fetchCandidates()
    fetchJobs()
  }, [])

  const fetchInterviews = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const params: {
        status?: string
        candidateId?: string
        jobId?: string
        page?: number
        limit?: number
      } = {}
      
      if (filterStatus && filterStatus.trim()) {
        params.status = filterStatus
      }
      
      const response = await interviewsService.getInterviews(params)
      
      if (response.success && response.data) {
        // Handle both array and paginated responses
        let interviewsArray: Interview[] = []
        if (Array.isArray(response.data)) {
          interviewsArray = response.data
        } else if (response.data.interviews) {
          interviewsArray = response.data.interviews
        }
        
        // Filter by search query if provided
        if (debouncedSearch.trim()) {
          const searchLower = debouncedSearch.toLowerCase()
          interviewsArray = interviewsArray.filter((interview) => {
            const candidateName = typeof interview.candidateId === 'object' 
              ? interview.candidateId.name 
              : ''
            const jobTitle = interview.jobId && typeof interview.jobId === 'object'
              ? interview.jobId.title
              : ''
            return candidateName.toLowerCase().includes(searchLower) ||
                   jobTitle.toLowerCase().includes(searchLower) ||
                   interview.location.toLowerCase().includes(searchLower)
          })
        }
        
        setInterviews(interviewsArray)
      } else {
        setInterviews([])
      }
    } catch (err: any) {
      console.error('Error fetching interviews:', err)
      setError(err.response?.data?.error || 'Failed to load interviews')
      setInterviews([])
    } finally {
      setIsLoading(false)
    }
  }

  const fetchCandidates = async () => {
    try {
      setIsLoadingCandidates(true)
      const response = await candidatesService.getCandidates()
      if (response.success && response.data) {
        const candidatesArray = Array.isArray(response.data)
          ? response.data
          : response.data.candidates || []
        setCandidates(candidatesArray)
      }
    } catch (error) {
      console.error('Error fetching candidates:', error)
    } finally {
      setIsLoadingCandidates(false)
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

  const getStatusColor = (status: string) => {
    const upperStatus = status.toUpperCase()
    switch (upperStatus) {
      case 'SCHEDULED':
        return { bg: '#eff6ff', text: '#2563eb', icon: FiClock }
      case 'COMPLETED':
        return { bg: '#ecfdf5', text: '#10b981', icon: FiCheckCircle }
      case 'CANCELLED':
        return { bg: '#fee2e2', text: '#ef4444', icon: FiXCircle }
      case 'RESCHEDULED':
        return { bg: '#fef3c7', text: '#f59e0b', icon: FiCalendar }
      default:
        return { bg: '#f3f4f6', text: '#6b7280', icon: FiClock }
    }
  }

  const formatInterviewType = (type: string) => {
    switch (type) {
      case 'VIDEO_CALL':
        return 'Video Call'
      case 'IN_PERSON':
        return 'In-Person'
      case 'PHONE':
        return 'Phone'
      default:
        return type
    }
  }

  const getCandidateName = (candidateId: string | { _id: string; name: string }) => {
    if (typeof candidateId === 'object' && candidateId.name) {
      return candidateId.name
    }
    const candidate = candidates.find(c => c._id === candidateId)
    return candidate?.name || 'Unknown Candidate'
  }

  const getJobTitle = (jobId?: string | { _id: string; title: string }) => {
    if (!jobId) return 'No Job'
    if (typeof jobId === 'object' && jobId.title) {
      return jobId.title
    }
    const job = jobs.find(j => j._id === jobId)
    return job?.title || 'Unknown Job'
  }

  const [isGeneratingMeetLink, setIsGeneratingMeetLink] = useState(false)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setFormError(null)

    // Auto-generate Google Meet link when type is changed to VIDEO_CALL
    if (name === 'type' && value === 'VIDEO_CALL' && !formData.location) {
      generateGoogleMeetLink()
    }
  }

  const generateGoogleMeetLink = async () => {
    setIsGeneratingMeetLink(true)
    setFormError(null)
    
    try {
      // Create Meet link via API (only valid method)
      // This will automatically trigger sign-in if needed
      const result = await googleCalendarService.createMeetLink()
      
      if (result.success && result.meetLink) {
        setFormData((prev) => ({ ...prev, location: result.meetLink! }))
        // Clear any previous errors on success
        setFormError(null)
      } else {
        // Show error message to user with actionable guidance
        const errorMessage = result.error || 'Failed to generate Google Meet link. Please try again.'
        setFormError(errorMessage)
        console.error('Failed to generate Meet link:', result.error)
      }
    } catch (error: any) {
      console.error('Error generating Meet link:', error)
      const errorMessage = error.message || 'Failed to generate Google Meet link. Please ensure popups are enabled and try again.'
      setFormError(errorMessage)
    } finally {
      setIsGeneratingMeetLink(false)
    }
  }

  const handleView = async (interviewId: string) => {
    if (!interviewId) return

    try {
      const response = await interviewsService.getInterviewById(interviewId)
      if (response.success) {
        setViewingInterview(response.data)
        setIsViewModalOpen(true)
      }
    } catch (error: any) {
      console.error('Error fetching interview:', error)
      setFormError(error.response?.data?.error || 'Failed to load interview details')
    }
  }

  const handleEdit = async (interviewId: string) => {
    if (!interviewId) return

    try {
      const response = await interviewsService.getInterviewById(interviewId)
      if (response.success) {
        const interview = response.data
        setFormData({
          candidateId: typeof interview.candidateId === 'object' ? interview.candidateId._id : interview.candidateId,
          jobId: interview.jobId ? (typeof interview.jobId === 'object' ? interview.jobId._id : interview.jobId) : '',
          interviewerId: typeof interview.interviewerId === 'object' ? interview.interviewerId._id : interview.interviewerId,
          date: interview.date ? new Date(interview.date).toISOString().split('T')[0] : '',
          time: interview.time || '',
          duration: interview.duration || 60,
          type: interview.type || 'VIDEO_CALL',
          location: interview.location || '',
          status: interview.status || 'SCHEDULED',
          notes: interview.notes || '',
        })
        setEditingInterviewId(interviewId)
        setIsModalOpen(true)
      }
    } catch (error: any) {
      console.error('Error fetching interview for edit:', error)
      setFormError(error.response?.data?.error || 'Failed to load interview details')
    }
  }

  const handleDelete = async (interviewId: string) => {
    if (!interviewId) return

    if (!window.confirm('Are you sure you want to cancel this interview? This action cannot be undone.')) {
      return
    }

    setIsDeleting(interviewId)

    try {
      await interviewsService.deleteInterview(interviewId)
      fetchInterviews()
    } catch (error: any) {
      console.error('Error deleting interview:', error)
      setFormError(error.response?.data?.error || 'Failed to cancel interview')
    } finally {
      setIsDeleting(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setIsSubmitting(true)

    try {
      // Clean up the data
      const payload: CreateInterviewData = {
        candidateId: formData.candidateId.trim(),
        interviewerId: formData.interviewerId.trim(),
        date: formData.date,
        time: formData.time,
        duration: Number(formData.duration),
        type: formData.type,
        location: formData.location.trim(),
        status: formData.status || 'SCHEDULED',
      }

      if (formData.jobId && formData.jobId.trim()) {
        payload.jobId = formData.jobId.trim()
      }

      if (formData.notes && formData.notes.trim()) {
        payload.notes = formData.notes.trim()
      }

      if (editingInterviewId) {
        const response = await interviewsService.updateInterview(editingInterviewId, payload)
        if (response.success) {
          handleCloseModal()
          fetchInterviews()
        }
      } else {
        const response = await interviewsService.createInterview(payload)
        if (response.success) {
          handleCloseModal()
          fetchInterviews()
        }
      }
    } catch (error: any) {
      console.error('Error saving interview:', error)
      setFormError(error.response?.data?.error || 'Failed to save interview')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingInterviewId(null)
    setFormError(null)
    setFormData({
      candidateId: '',
      jobId: '',
      interviewerId: formData.interviewerId || '', // Keep interviewerId
      date: '',
      time: '',
      duration: 60,
      type: 'VIDEO_CALL',
      location: '',
      status: 'SCHEDULED',
      notes: '',
    })
  }

  const handleOpenAddModal = () => {
    setEditingInterviewId(null)
    setFormData({
      candidateId: '',
      jobId: '',
      interviewerId: formData.interviewerId || '',
      date: '',
      time: '',
      duration: 60,
      type: 'VIDEO_CALL',
      location: '',
      status: 'SCHEDULED',
      notes: '',
    })
    setIsModalOpen(true)
    // Auto-generate Google Meet link when opening modal for new interview
    setTimeout(() => {
      generateGoogleMeetLink()
    }, 100)
  }

  const handleSyncToGoogleCalendar = async (interview: Interview) => {
    if (!interview._id) return

    setIsSyncingToGoogle(interview._id)
    setGoogleCalendarError(null)

    try {
      const candidateName = getCandidateName(interview.candidateId)
      const jobTitle = getJobTitle(interview.jobId)

      // Validate interview has required date and time
      if (!interview.date || !interview.time) {
        throw new Error('Interview date and time are required')
      }

      // Try to create event via API first
      const result = await googleCalendarService.createEvent(interview, candidateName, jobTitle)

      if (result.success && result.eventUrl) {
        // Open the event in Google Calendar
        window.open(result.eventUrl, '_blank')
      } else if (result.error) {
        // If API fails, fall back to generating a link
        try {
          const calendarLink = googleCalendarService.generateCalendarLink(interview, candidateName, jobTitle)
          window.open(calendarLink, '_blank')
        } catch (linkError: any) {
          console.error('Error generating calendar link:', linkError)
          setGoogleCalendarError(linkError.message || 'Failed to generate calendar link')
        }
      }
    } catch (error: any) {
      console.error('Error syncing to Google Calendar:', error)
      
      // Try to fall back to generating a link
      try {
        const candidateName = getCandidateName(interview.candidateId)
        const jobTitle = getJobTitle(interview.jobId)
        const calendarLink = googleCalendarService.generateCalendarLink(interview, candidateName, jobTitle)
        window.open(calendarLink, '_blank')
      } catch (linkError: any) {
        console.error('Error generating calendar link:', linkError)
        setGoogleCalendarError(error.message || linkError.message || 'Failed to sync to Google Calendar. Please check the interview date and time.')
      }
    } finally {
      setIsSyncingToGoogle(null)
    }
  }

  const handleCalendarEventSelect = (event: any) => {
    if (event?.resource?.interview?._id) {
      handleView(event.resource.interview._id)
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
          <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#000000', marginBottom: '0.25rem' }}>
            Interviews
          </h1>
          <p style={{ fontSize: '1rem', color: '#000000' }}>
            Schedule and manage candidate interviews
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <div style={{ display: 'flex', border: '1px solid #d1d5db', borderRadius: '0.5rem', overflow: 'hidden' }}>
            <button
              onClick={() => setViewMode('list')}
              style={{
                padding: '0.5rem 1rem',
                border: 'none',
                backgroundColor: viewMode === 'list' ? '#2563eb' : '#ffffff',
                color: viewMode === 'list' ? '#ffffff' : '#000000',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: 500,
              }}
            >
              List
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              style={{
                padding: '0.5rem 1rem',
                border: 'none',
                borderLeft: '1px solid #d1d5db',
                backgroundColor: viewMode === 'calendar' ? '#2563eb' : '#ffffff',
                color: viewMode === 'calendar' ? '#ffffff' : '#000000',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: 500,
              }}
            >
              Calendar
            </button>
          </div>
          <button
            onClick={handleOpenAddModal}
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
            <FiPlus style={{ marginRight: '0.5rem', width: '1.25rem', height: '1.25rem' }} />
            Schedule Interview
          </button>
        </div>
      </div>

      {/* Search and Filter */}
      {viewMode === 'list' && (
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ position: 'relative', flex: 1 }}>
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
              placeholder="Search by candidate name, job title, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem 0.75rem 0.75rem 2.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                outline: 'none',
                color: '#000000',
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
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{
                padding: '0.75rem 2.5rem 0.75rem 1rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                backgroundColor: '#ffffff',
                cursor: 'pointer',
                outline: 'none',
                color: '#000000',
              }}
            >
              <option value="">All Status</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="RESCHEDULED">Rescheduled</option>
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
        </div>
      )}

      {/* Error Message */}
      {error && (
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
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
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

      {/* Google Calendar Error Message */}
      {googleCalendarError && (
        <div style={{
          padding: '1rem',
          borderRadius: '0.5rem',
          backgroundColor: '#fef3c7',
          border: '1px solid #f59e0b',
          color: '#92400e',
          marginBottom: '1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <span>{googleCalendarError}</span>
          <button
            onClick={() => setGoogleCalendarError(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#92400e',
              cursor: 'pointer',
              padding: '0.25rem',
            }}
          >
            <FiX style={{ width: '1rem', height: '1rem' }} />
          </button>
        </div>
      )}

      {/* Interviews List */}
      {viewMode === 'list' ? (
        <div>
          {isLoading ? (
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '0.5rem',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
              padding: '3rem',
              textAlign: 'center',
            }}>
              <p style={{ fontSize: '1rem', color: '#000000' }}>Loading interviews...</p>
            </div>
          ) : Array.isArray(interviews) && interviews.length === 0 ? (
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '0.5rem',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
              padding: '3rem',
              textAlign: 'center',
            }}>
              <FiCalendar style={{ width: '3rem', height: '3rem', color: '#9ca3af', margin: '0 auto 1rem' }} />
              <p style={{ fontSize: '1rem', color: '#000000', marginBottom: '0.5rem' }}>
                No interviews scheduled
              </p>
              <p style={{ fontSize: '0.875rem', color: '#000000' }}>
                {searchQuery || filterStatus ? 'Try adjusting your search or filters' : 'Schedule your first interview to get started'}
              </p>
            </div>
          ) : (
            Array.isArray(interviews) && interviews.map((interview) => {
              const statusColors = getStatusColor(interview.status || '')
              const StatusIcon = statusColors.icon
              const candidateName = getCandidateName(interview.candidateId)
              const jobTitle = getJobTitle(interview.jobId)
              
              return (
                <div key={interview._id} style={cardStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
                        <div style={{
                          width: '3rem',
                          height: '3rem',
                          borderRadius: '50%',
                          backgroundColor: '#eff6ff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <FiUser style={{ width: '1.5rem', height: '1.5rem', color: '#2563eb' }} />
                        </div>
                        <div>
                          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#000000', marginBottom: '0.25rem' }}>
                            {candidateName}
                          </h3>
                          <p style={{ fontSize: '0.875rem', color: '#000000' }}>
                            {jobTitle}
                          </p>
                        </div>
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
                          textTransform: 'capitalize',
                        }}>
                          <StatusIcon style={{ width: '0.875rem', height: '0.875rem' }} />
                          {interview.status?.toLowerCase()}
                        </span>
                      </div>
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '1rem',
                        padding: '1rem',
                        backgroundColor: '#f9fafb',
                        borderRadius: '0.5rem',
                        fontSize: '0.875rem',
                        color: '#000000',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <FiCalendar style={{ width: '1rem', height: '1rem', color: '#6b7280' }} />
                          <span style={{ color: '#000000' }}><strong style={{ color: '#000000' }}>{new Date(interview.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</strong></span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <FiClock style={{ width: '1rem', height: '1rem', color: '#6b7280' }} />
                          <span style={{ color: '#000000' }}><strong style={{ color: '#000000' }}>{interview.time}</strong> ({interview.duration} min)</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <FiMapPin style={{ width: '1rem', height: '1rem', color: '#6b7280' }} />
                          {interview.location && interview.location.includes('meet.google.com') ? (
                            <a
                              href={interview.location}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                color: '#2563eb',
                                textDecoration: 'none',
                                fontWeight: 500,
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                              onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
                            >
                              {interview.location}
                            </a>
                          ) : (
                            <span style={{ color: '#000000' }}>{interview.location}</span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <FiPhone style={{ width: '1rem', height: '1rem', color: '#6b7280' }} />
                          <span style={{ color: '#000000' }}>{formatInterviewType(interview.type || 'VIDEO_CALL')}</span>
                        </div>
                      </div>
                      {interview.notes && (
                        <p style={{
                          marginTop: '0.75rem',
                          padding: '0.75rem',
                          backgroundColor: '#fef3c7',
                          borderRadius: '0.375rem',
                          fontSize: '0.875rem',
                          color: '#000000',
                        }}>
                          <strong style={{ color: '#000000' }}>Notes:</strong> {interview.notes}
                        </p>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => interview._id && handleSyncToGoogleCalendar(interview)}
                        disabled={isSyncingToGoogle === interview._id}
                        style={{
                          padding: '0.5rem',
                          border: '1px solid #10b981',
                          borderRadius: '0.375rem',
                          backgroundColor: '#ffffff',
                          cursor: isSyncingToGoogle === interview._id ? 'not-allowed' : 'pointer',
                          color: '#10b981',
                          opacity: isSyncingToGoogle === interview._id ? 0.5 : 1,
                        }}
                        title="Add to Google Calendar"
                      >
                        <FiExternalLink style={{ width: '1.125rem', height: '1.125rem' }} />
                      </button>
                      <button
                        onClick={() => interview._id && handleView(interview._id)}
                        style={{
                          padding: '0.5rem',
                          border: '1px solid #d1d5db',
                          borderRadius: '0.375rem',
                          backgroundColor: '#ffffff',
                          cursor: 'pointer',
                          color: '#000000',
                        }}
                        title="View"
                      >
                        <FiEye style={{ width: '1.125rem', height: '1.125rem' }} />
                      </button>
                      <button
                        onClick={() => interview._id && handleEdit(interview._id)}
                        style={{
                          padding: '0.5rem',
                          border: '1px solid #d1d5db',
                          borderRadius: '0.375rem',
                          backgroundColor: '#ffffff',
                          cursor: 'pointer',
                          color: '#000000',
                        }}
                        title="Edit"
                      >
                        <FiEdit style={{ width: '1.125rem', height: '1.125rem' }} />
                      </button>
                      <button
                        onClick={() => interview._id && handleDelete(interview._id)}
                        disabled={isDeleting === interview._id}
                        style={{
                          padding: '0.5rem',
                          border: '1px solid #fee2e2',
                          borderRadius: '0.375rem',
                          backgroundColor: '#ffffff',
                          cursor: isDeleting === interview._id ? 'not-allowed' : 'pointer',
                          color: '#ef4444',
                          opacity: isDeleting === interview._id ? 0.5 : 1,
                        }}
                        title="Cancel"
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
      ) : (
        <div>
          {Array.isArray(interviews) && interviews.length > 0 ? (
            <InterviewCalendar
              interviews={interviews}
              candidates={candidates}
              jobs={jobs}
              onSelectEvent={handleCalendarEventSelect}
            />
          ) : (
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '0.5rem',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
              padding: '2rem',
              textAlign: 'center',
            }}>
              <FiCalendar style={{ width: '3rem', height: '3rem', color: '#9ca3af', margin: '0 auto 1rem' }} />
              <p style={{ fontSize: '1rem', color: '#000000' }}>
                No interviews to display in calendar
              </p>
            </div>
          )}
        </div>
      )}

      {/* Schedule/Edit Interview Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingInterviewId ? 'Edit Interview' : 'Schedule Interview'}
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
              <label htmlFor="candidateId" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#000000', marginBottom: '0.5rem' }}>
                Candidate <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <select
                id="candidateId"
                name="candidateId"
                value={formData.candidateId}
                onChange={handleInputChange}
                required
                disabled={isLoadingCandidates}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: '#ffffff',
                  cursor: isLoadingCandidates ? 'not-allowed' : 'pointer',
                  color: '#000000',
                }}
                onFocus={(e) => {
                  if (!isLoadingCandidates) {
                    e.target.style.borderColor = '#2563eb'
                    e.target.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)'
                  }
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#d1d5db'
                  e.target.style.boxShadow = 'none'
                }}
              >
                <option value="">{isLoadingCandidates ? 'Loading candidates...' : 'Select a candidate'}</option>
                {candidates.map((candidate) => (
                  <option key={candidate._id} value={candidate._id}>
                    {candidate.name} {candidate.email ? `(${candidate.email})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="jobId" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#000000', marginBottom: '0.5rem' }}>
                Job (Optional)
              </label>
              <select
                id="jobId"
                name="jobId"
                value={formData.jobId}
                onChange={handleInputChange}
                disabled={isLoadingJobs}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: '#ffffff',
                  cursor: isLoadingJobs ? 'not-allowed' : 'pointer',
                  color: '#000000',
                }}
                onFocus={(e) => {
                  if (!isLoadingJobs) {
                    e.target.style.borderColor = '#2563eb'
                    e.target.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)'
                  }
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#d1d5db'
                  e.target.style.boxShadow = 'none'
                }}
              >
                <option value="">{isLoadingJobs ? 'Loading jobs...' : 'Select a job (optional)'}</option>
                {jobs.map((job) => (
                  <option key={job._id} value={job._id}>
                    {job.title} - {job.company}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label htmlFor="date" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#000000', marginBottom: '0.5rem' }}>
                Date <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="date"
                id="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                required
                min={new Date().toISOString().split('T')[0]}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  outline: 'none',
                  color: '#000000',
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
              <label htmlFor="time" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#000000', marginBottom: '0.5rem' }}>
                Time <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="time"
                id="time"
                name="time"
                value={formData.time}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  outline: 'none',
                  color: '#000000',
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label htmlFor="duration" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#000000', marginBottom: '0.5rem' }}>
                Duration (minutes) <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="number"
                id="duration"
                name="duration"
                value={formData.duration}
                onChange={handleInputChange}
                required
                min={15}
                step={15}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  outline: 'none',
                  color: '#000000',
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
              <label htmlFor="type" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#000000', marginBottom: '0.5rem' }}>
                Interview Type <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                  color: '#000000',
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
                <option value="VIDEO_CALL">Video Call</option>
                <option value="IN_PERSON">In-Person</option>
                <option value="PHONE">Phone</option>
              </select>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <label htmlFor="location" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#000000' }}>
                Location <span style={{ color: '#ef4444' }}>*</span>
              </label>
              {formData.type === 'VIDEO_CALL' && (
                <button
                  type="button"
                  onClick={generateGoogleMeetLink}
                  disabled={isGeneratingMeetLink}
                  style={{
                    padding: '0.5rem 1rem',
                    border: '1px solid #10b981',
                    borderRadius: '0.375rem',
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    backgroundColor: '#ffffff',
                    color: '#10b981',
                    cursor: isGeneratingMeetLink ? 'not-allowed' : 'pointer',
                    opacity: isGeneratingMeetLink ? 0.5 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}
                >
                  {isGeneratingMeetLink ? 'Generating...' : 'Generate Google Meet Link'}
                </button>
              )}
            </div>
            <input
              type="text"
              id="location"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              required
              placeholder={formData.type === 'VIDEO_CALL' ? 'Google Meet Link will be auto-generated' : formData.type === 'PHONE' ? 'e.g., Phone Number' : 'e.g., Office - Room 201'}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                outline: 'none',
                color: '#000000',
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
            {formData.type === 'VIDEO_CALL' && (
              <>
                {formData.location && formData.location.includes('meet.google.com') ? (
                  <p style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#10b981' }}>
                    ✓ Google Meet link generated
                  </p>
                ) : (
                  <p style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#6b7280' }}>
                    Click "Generate Google Meet Link" to create a meeting link. A popup will appear for Google Calendar authentication.
                  </p>
                )}
              </>
            )}
          </div>

          {editingInterviewId && (
            <div>
              <label htmlFor="status" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#000000', marginBottom: '0.5rem' }}>
                Status <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                  color: '#000000',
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
                <option value="SCHEDULED">Scheduled</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="RESCHEDULED">Rescheduled</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="notes" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#000000', marginBottom: '0.5rem' }}>
              Notes (Optional)
            </label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              rows={4}
              placeholder="Add any additional notes about this interview..."
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                outline: 'none',
                resize: 'vertical',
                fontFamily: 'inherit',
                color: '#000000',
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

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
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
                color: '#000000',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                opacity: isSubmitting ? 0.5 : 1,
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
                transition: 'background-color 0.2s',
              }}
              onMouseEnter={(e) => {
                if (!isSubmitting) {
                  e.currentTarget.style.backgroundColor = '#1d4ed8'
                }
              }}
              onMouseLeave={(e) => {
                if (!isSubmitting) {
                  e.currentTarget.style.backgroundColor = '#2563eb'
                }
              }}
            >
              {isSubmitting ? (editingInterviewId ? 'Updating...' : 'Scheduling...') : (editingInterviewId ? 'Update Interview' : 'Schedule Interview')}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Interview Modal */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false)
          setViewingInterview(null)
        }}
        title="Interview Details"
        size="lg"
      >
        {viewingInterview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#000000', marginBottom: '0.25rem' }}>
                  Candidate
                </h4>
                <p style={{ fontSize: '1rem', color: '#000000', fontWeight: 500 }}>
                  {getCandidateName(viewingInterview.candidateId)}
                </p>
              </div>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#000000', marginBottom: '0.25rem' }}>
                  Job
                </h4>
                <p style={{ fontSize: '1rem', color: '#000000', fontWeight: 500 }}>
                  {getJobTitle(viewingInterview.jobId)}
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#000000', marginBottom: '0.25rem' }}>
                  Date
                </h4>
                <p style={{ fontSize: '1rem', color: '#000000', fontWeight: 500 }}>
                  {new Date(viewingInterview.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#000000', marginBottom: '0.25rem' }}>
                  Time
                </h4>
                <p style={{ fontSize: '1rem', color: '#000000', fontWeight: 500 }}>
                  {viewingInterview.time} ({viewingInterview.duration} minutes)
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#000000', marginBottom: '0.25rem' }}>
                  Type
                </h4>
                <p style={{ fontSize: '1rem', color: '#000000', fontWeight: 500 }}>
                  {formatInterviewType(viewingInterview.type || 'VIDEO_CALL')}
                </p>
              </div>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#000000', marginBottom: '0.25rem' }}>
                  Status
                </h4>
                <span style={{
                  display: 'inline-block',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  backgroundColor: getStatusColor(viewingInterview.status || '').bg,
                  color: getStatusColor(viewingInterview.status || '').text,
                  textTransform: 'capitalize',
                }}>
                  {viewingInterview.status?.toLowerCase()}
                </span>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#000000', marginBottom: '0.25rem' }}>
                Location
              </h4>
              {viewingInterview.location && viewingInterview.location.includes('meet.google.com') ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <a
                    href={viewingInterview.location}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: '1rem',
                      color: '#2563eb',
                      fontWeight: 500,
                      textDecoration: 'none',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                    onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
                  >
                    {viewingInterview.location}
                  </a>
                  <FiExternalLink style={{ width: '1rem', height: '1rem', color: '#2563eb' }} />
                </div>
              ) : (
                <p style={{ fontSize: '1rem', color: '#000000', fontWeight: 500 }}>
                  {viewingInterview.location}
                </p>
              )}
            </div>

            {viewingInterview.notes && (
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#000000', marginBottom: '0.5rem' }}>
                  Notes
                </h4>
                <p style={{
                  padding: '1rem',
                  backgroundColor: '#f9fafb',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  color: '#000000',
                  lineHeight: '1.6',
                }}>
                  {viewingInterview.notes}
                </p>
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
              <button
                onClick={() => viewingInterview && handleSyncToGoogleCalendar(viewingInterview)}
                disabled={isSyncingToGoogle === viewingInterview._id}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: '1px solid #10b981',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  backgroundColor: '#ffffff',
                  color: '#10b981',
                  cursor: isSyncingToGoogle === viewingInterview._id ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  opacity: isSyncingToGoogle === viewingInterview._id ? 0.5 : 1,
                }}
              >
                <FiExternalLink style={{ width: '1rem', height: '1rem' }} />
                Add to Google Calendar
              </button>
              <button
                onClick={() => {
                  setIsViewModalOpen(false)
                  viewingInterview._id && handleEdit(viewingInterview._id)
                }}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  backgroundColor: '#ffffff',
                  color: '#000000',
                  cursor: 'pointer',
                }}
              >
                Edit Interview
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default Interviews

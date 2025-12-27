import { useState, useEffect } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import { FiPlus, FiSearch, FiFilter, FiEdit, FiTrash2, FiEye, FiBriefcase, FiMapPin, FiClock, FiUsers } from 'react-icons/fi'
import Modal from '../components/Modal'
import { jobsService } from '../services/jobs.service'
import type { CreateJobData, Job } from '../services/jobs.service'

const Jobs = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 })
  const [editingJobId, setEditingJobId] = useState<string | null>(null)
  const [viewingJob, setViewingJob] = useState<Job | null>(null)
  
  // Form state
  const [formData, setFormData] = useState<CreateJobData>({
    title: '',
    description: '',
    company: '',
    location: '',
    type: 'FULL_TIME',
    status: 'DRAFT',
  })

  // Fetch jobs from API
  useEffect(() => {
    fetchJobs()
  }, [filterStatus, searchQuery])

  const fetchJobs = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const params: { status?: string; search?: string; page?: number; limit?: number } = {
        page: pagination.page,
        limit: pagination.limit,
      }
      
      // Add status filter if provided
      if (filterStatus && filterStatus.trim()) {
        params.status = filterStatus
      }
      
      // Add search query if provided
      if (searchQuery.trim()) {
        params.search = searchQuery.trim()
      }
      
      const response = await jobsService.getJobs(params)
      
      if (response.success && response.data) {
        // Access jobs from response.data.jobs
        const jobsArray = Array.isArray(response.data.jobs) ? response.data.jobs : []
        setJobs(jobsArray)
        
        // Update pagination if available
        if (response.data.pagination) {
          setPagination((prev) => ({
            ...prev,
            ...response.data.pagination,
          }))
        }
      } else {
        setJobs([])
      }
    } catch (err: any) {
      console.error('Error fetching jobs:', err)
      setError(err.response?.data?.error || 'Failed to load jobs')
      setJobs([]) // Set empty array on error
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    const upperStatus = status.toUpperCase()
    switch (upperStatus) {
      case 'ACTIVE':
        return { bg: '#ecfdf5', text: '#10b981', border: '#10b981' }
      case 'DRAFT':
        return { bg: '#fef3c7', text: '#f59e0b', border: '#f59e0b' }
      case 'CLOSED':
        return { bg: '#fee2e2', text: '#ef4444', border: '#ef4444' }
      default:
        return { bg: '#f3f4f6', text: '#6b7280', border: '#6b7280' }
    }
  }

  const formatJobType = (type: string) => {
    switch (type) {
      case 'FULL_TIME':
        return 'Full-time'
      case 'PART_TIME':
        return 'Part-time'
      case 'CONTRACT':
        return 'Contract'
      case 'INTERNSHIP':
        return 'Internship'
      default:
        return type
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setFormError(null)
  }

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({
        openOnClick: false,
      }),
    ],
    content: formData.description || '',
    onUpdate: ({ editor }) => {
      const html = editor.getHTML()
      setFormData((prev) => ({ ...prev, description: html }))
      setFormError(null)
    },
    editorProps: {
      attributes: {
        'data-placeholder': 'We are looking for a skilled software engineer...',
      },
    },
  })

  // Update editor content when formData changes (for edit mode) or modal opens
  useEffect(() => {
    if (editor && isModalOpen) {
      const currentContent = editor.getHTML()
      const newContent = formData.description || ''
      if (currentContent !== newContent) {
        editor.commands.setContent(newContent)
      }
    }
  }, [formData.description, editor, isModalOpen])

  const handleView = async (jobId: string) => {
    if (!jobId) return

    try {
      const response = await jobsService.getJobById(jobId)
      if (response.success) {
        setViewingJob(response.data)
        setIsViewModalOpen(true)
      }
    } catch (error: any) {
      console.error('Error fetching job:', error)
      setFormError(error.response?.data?.error || 'Failed to load job details')
    }
  }

  const handleEdit = async (jobId: string) => {
    if (!jobId) return

    try {
      const response = await jobsService.getJobById(jobId)
      if (response.success) {
        const job = response.data
        setFormData({
          title: job.title || '',
          description: job.description || '',
          company: job.company || '',
          location: job.location || '',
          type: job.type || 'FULL_TIME',
          status: job.status || 'DRAFT',
        })
        setEditingJobId(jobId)
        setIsModalOpen(true)
      }
    } catch (error: any) {
      console.error('Error fetching job for edit:', error)
      setFormError(error.response?.data?.error || 'Failed to load job details')
    }
  }

  const handleDelete = async (jobId: string) => {
    if (!jobId) return

    // Confirm deletion
    if (!window.confirm('Are you sure you want to delete this job? This action cannot be undone.')) {
      return
    }

    setIsDeleting(jobId)

    try {
      await jobsService.deleteJob(jobId)
      // Refresh jobs list
      fetchJobs()
    } catch (error: any) {
      console.error('Error deleting job:', error)
      setFormError(error.response?.data?.error || 'Failed to delete job')
    } finally {
      setIsDeleting(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setIsSubmitting(true)

    try {
      if (editingJobId) {
        // Update existing job
        const response = await jobsService.updateJob(editingJobId, formData)
        if (response.success) {
          handleCloseModal()
          fetchJobs()
        }
      } else {
        // Create new job
        const response = await jobsService.createJob(formData)
        if (response.success) {
          handleCloseModal()
          fetchJobs()
        }
      }
    } catch (error: any) {
      console.error('Error saving job:', error)
      setFormError(error.response?.data?.error || 'Failed to save job')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingJobId(null)
    setFormError(null)
    setFormData({
      title: '',
      description: '',
      company: '',
      location: '',
      type: 'FULL_TIME',
      status: 'DRAFT',
    })
    if (editor) {
      editor.commands.setContent('')
    }
  }

  const handleOpenAddModal = () => {
    setEditingJobId(null)
    setFormData({
      title: '',
      description: '',
      company: '',
      location: '',
      type: 'FULL_TIME',
      status: 'DRAFT',
    })
    setIsModalOpen(true)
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
            Jobs
          </h1>
          <p style={{ fontSize: '1rem', color: '#6b7280' }}>
            Manage your job postings and track applications
          </p>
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
          Add Job
        </button>
      </div>

      {/* Search and Filter */}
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
            placeholder="Search jobs by title, company, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                fetchJobs()
              }
            }}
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
              // Fetch when user leaves the search field
              fetchJobs()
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
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="CLOSED">Closed</option>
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

      {/* Error Message */}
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

      {/* Jobs List */}
      <div>
        {isLoading ? (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '0.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
            padding: '3rem',
            textAlign: 'center',
          }}>
            <p style={{ fontSize: '1rem', color: '#6b7280' }}>Loading jobs...</p>
          </div>
        ) : Array.isArray(jobs) && jobs.length === 0 ? (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '0.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
            padding: '3rem',
            textAlign: 'center',
          }}>
            <FiBriefcase style={{ width: '3rem', height: '3rem', color: '#9ca3af', margin: '0 auto 1rem' }} />
            <p style={{ fontSize: '1rem', color: '#6b7280', marginBottom: '0.5rem' }}>
              No jobs found
            </p>
            <p style={{ fontSize: '0.875rem', color: '#9ca3af' }}>
              {searchQuery || filterStatus ? 'Try adjusting your search or filters' : 'Create your first job posting to get started'}
            </p>
          </div>
        ) : (
          Array.isArray(jobs) && jobs.map((job) => {
            const statusColors = getStatusColor(job.status || '')
            return (
              <div key={job._id} style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                      <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#111827' }}>
                        {job.title}
                      </h3>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                        backgroundColor: statusColors.bg,
                        color: statusColors.text,
                        border: `1px solid ${statusColors.border}`,
                        textTransform: 'capitalize',
                      }}>
                        {job.status?.toLowerCase()}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>
                      {job.company}
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <FiMapPin style={{ width: '1rem', height: '1rem' }} />
                        {job.location}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <FiBriefcase style={{ width: '1rem', height: '1rem' }} />
                        {formatJobType(job.type || 'FULL_TIME')}
                      </span>
                      {job.postedDate && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <FiClock style={{ width: '1rem', height: '1rem' }} />
                          Posted {new Date(job.postedDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => job._id && handleView(job._id)}
                      style={{
                        padding: '0.5rem',
                        border: '1px solid #d1d5db',
                        borderRadius: '0.375rem',
                        backgroundColor: '#ffffff',
                        cursor: 'pointer',
                        color: '#374151',
                      }}
                      title="View"
                    >
                      <FiEye style={{ width: '1.125rem', height: '1.125rem' }} />
                    </button>
                    <button
                      onClick={() => job._id && handleEdit(job._id)}
                      style={{
                        padding: '0.5rem',
                        border: '1px solid #d1d5db',
                        borderRadius: '0.375rem',
                        backgroundColor: '#ffffff',
                        cursor: 'pointer',
                        color: '#374151',
                      }}
                      title="Edit"
                    >
                      <FiEdit style={{ width: '1.125rem', height: '1.125rem' }} />
                    </button>
                    <button
                      onClick={() => job._id && handleDelete(job._id)}
                      disabled={isDeleting === job._id}
                      style={{
                        padding: '0.5rem',
                        border: '1px solid #fee2e2',
                        borderRadius: '0.375rem',
                        backgroundColor: '#ffffff',
                        cursor: isDeleting === job._id ? 'not-allowed' : 'pointer',
                        color: '#ef4444',
                        opacity: isDeleting === job._id ? 0.5 : 1,
                      }}
                      title="Delete"
                    >
                      <FiTrash2 style={{ width: '1.125rem', height: '1.125rem' }} />
                    </button>
                  </div>
                </div>
                {job.views !== undefined && (
                  <div style={{
                    display: 'flex',
                    gap: '2rem',
                    paddingTop: '1rem',
                    borderTop: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    color: '#6b7280',
                  }}>
                    <span>
                      <strong style={{ color: '#111827' }}>{job.views}</strong> views
                    </span>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Add/Edit Job Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingJobId ? 'Edit Job' : 'Create New Job'}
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

          <div>
            <label htmlFor="title" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
              Job Title <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              required
              placeholder="e.g., Software Engineer"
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
            <label htmlFor="description" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
              Description
            </label>
            <div style={{
              border: '1px solid #d1d5db',
              borderRadius: '0.5rem',
              overflow: 'hidden',
              backgroundColor: '#ffffff',
            }}>
              {/* Toolbar */}
              <div style={{
                display: 'flex',
                gap: '0.25rem',
                padding: '0.5rem',
                borderBottom: '1px solid #d1d5db',
                flexWrap: 'wrap',
                backgroundColor: '#f9fafb',
              }}>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleBold().run()}
                  disabled={!editor?.can().chain().focus().toggleBold().run()}
                  style={{
                    padding: '0.5rem',
                    border: 'none',
                    borderRadius: '0.25rem',
                    backgroundColor: editor?.isActive('bold') ? '#e5e7eb' : 'transparent',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: editor?.isActive('bold') ? 700 : 400,
                  }}
                  title="Bold"
                >
                  <strong>B</strong>
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleItalic().run()}
                  disabled={!editor?.can().chain().focus().toggleItalic().run()}
                  style={{
                    padding: '0.5rem',
                    border: 'none',
                    borderRadius: '0.25rem',
                    backgroundColor: editor?.isActive('italic') ? '#e5e7eb' : 'transparent',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontStyle: editor?.isActive('italic') ? 'italic' : 'normal',
                  }}
                  title="Italic"
                >
                  <em>I</em>
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleBulletList().run()}
                  style={{
                    padding: '0.5rem',
                    border: 'none',
                    borderRadius: '0.25rem',
                    backgroundColor: editor?.isActive('bulletList') ? '#e5e7eb' : 'transparent',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                  }}
                  title="Bullet List"
                >
                  •
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                  style={{
                    padding: '0.5rem',
                    border: 'none',
                    borderRadius: '0.25rem',
                    backgroundColor: editor?.isActive('orderedList') ? '#e5e7eb' : 'transparent',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                  }}
                  title="Numbered List"
                >
                  1.
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().undo().run()}
                  disabled={!editor?.can().chain().focus().undo().run()}
                  style={{
                    padding: '0.5rem',
                    border: 'none',
                    borderRadius: '0.25rem',
                    backgroundColor: 'transparent',
                    cursor: editor?.can().chain().focus().undo().run() ? 'pointer' : 'not-allowed',
                    fontSize: '0.875rem',
                    opacity: editor?.can().chain().focus().undo().run() ? 1 : 0.5,
                  }}
                  title="Undo"
                >
                  ↶
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().redo().run()}
                  disabled={!editor?.can().chain().focus().redo().run()}
                  style={{
                    padding: '0.5rem',
                    border: 'none',
                    borderRadius: '0.25rem',
                    backgroundColor: 'transparent',
                    cursor: editor?.can().chain().focus().redo().run() ? 'pointer' : 'not-allowed',
                    fontSize: '0.875rem',
                    opacity: editor?.can().chain().focus().redo().run() ? 1 : 0.5,
                  }}
                  title="Redo"
                >
                  ↷
                </button>
              </div>
              <EditorContent editor={editor} style={{ minHeight: '150px', padding: '0.75rem' }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label htmlFor="company" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
                Company <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="text"
                id="company"
                name="company"
                value={formData.company}
                onChange={handleInputChange}
                required
                placeholder="e.g., Tech Corp"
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
                Location <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="text"
                id="location"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                required
                placeholder="e.g., Remote"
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label htmlFor="type" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
                Job Type <span style={{ color: '#ef4444' }}>*</span>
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
                <option value="FULL_TIME">Full Time</option>
                <option value="PART_TIME">Part Time</option>
                <option value="CONTRACT">Contract</option>
                <option value="INTERNSHIP">Internship</option>
              </select>
            </div>

            <div>
              <label htmlFor="status" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.5rem' }}>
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
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>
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
                color: '#374151',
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
              {isSubmitting ? (editingJobId ? 'Updating...' : 'Creating...') : (editingJobId ? 'Update Job' : 'Create Job')}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Job Modal */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false)
          setViewingJob(null)
        }}
        title="Job Details"
        size="lg"
      >
        {viewingJob && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                  Job Title
                </h4>
                <p style={{ fontSize: '1rem', color: '#111827', fontWeight: 500 }}>
                  {viewingJob.title}
                </p>
              </div>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                  Company
                </h4>
                <p style={{ fontSize: '1rem', color: '#111827', fontWeight: 500 }}>
                  {viewingJob.company}
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                  Location
                </h4>
                <p style={{ fontSize: '1rem', color: '#111827', fontWeight: 500 }}>
                  {viewingJob.location}
                </p>
              </div>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                  Job Type
                </h4>
                <p style={{ fontSize: '1rem', color: '#111827', fontWeight: 500 }}>
                  {formatJobType(viewingJob.type || 'FULL_TIME')}
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                  Status
                </h4>
                <span style={{
                  display: 'inline-block',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  backgroundColor: getStatusColor(viewingJob.status || '').bg,
                  color: getStatusColor(viewingJob.status || '').text,
                  border: `1px solid ${getStatusColor(viewingJob.status || '').border}`,
                  textTransform: 'capitalize',
                }}>
                  {viewingJob.status?.toLowerCase()}
                </span>
              </div>
              {viewingJob.views !== undefined && (
                <div>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                    Views
                  </h4>
                  <p style={{ fontSize: '1rem', color: '#111827', fontWeight: 500 }}>
                    {viewingJob.views}
                  </p>
                </div>
              )}
            </div>

            {viewingJob.description && (
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.5rem' }}>
                  Description
                </h4>
                <div
                  style={{
                    padding: '1rem',
                    backgroundColor: '#f9fafb',
                    borderRadius: '0.5rem',
                    fontSize: '0.875rem',
                    color: '#111827',
                    lineHeight: '1.6',
                  }}
                  dangerouslySetInnerHTML={{ __html: viewingJob.description }}
                />
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              {viewingJob.postedDate && (
                <div>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                    Posted Date
                  </h4>
                  <p style={{ fontSize: '0.875rem', color: '#111827' }}>
                    {new Date(viewingJob.postedDate).toLocaleString()}
                  </p>
                </div>
              )}
              {viewingJob.createdAt && (
                <div>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                    Created At
                  </h4>
                  <p style={{ fontSize: '0.875rem', color: '#111827' }}>
                    {new Date(viewingJob.createdAt).toLocaleString()}
                  </p>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
              <button
                onClick={() => {
                  setIsViewModalOpen(false)
                  viewingJob._id && handleEdit(viewingJob._id)
                }}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  backgroundColor: '#ffffff',
                  color: '#374151',
                  cursor: 'pointer',
                }}
              >
                Edit Job
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default Jobs

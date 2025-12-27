import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiBriefcase, FiFileText, FiUsers, FiCalendar, FiTrendingUp, FiClock } from 'react-icons/fi'
import { jobsService } from '../services/jobs.service'
import { cvsService } from '../services/cvs.service'
import { candidatesService } from '../services/candidates.service'
import { interviewsService } from '../services/interviews.service'
import { ROUTES } from '../utils/constants'

interface Activity {
  type: string
  candidate: string
  job: string
  time: string
  timestamp: number
}

const Dashboard = () => {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState({
    activeJobs: 0,
    cvsAnalyzed: 0,
    candidates: 0,
    interviews: 0,
  })
  const [recentActivity, setRecentActivity] = useState<Activity[]>([])
  const [quickStats, setQuickStats] = useState({
    hiringRate: 0,
    cvProcessing: 0,
    interviewCompletion: 0,
  })

  const statCardStyle: React.CSSProperties = {
    backgroundColor: '#ffffff',
    borderRadius: '0.5rem',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    padding: '1.5rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  }

  const sectionCardStyle: React.CSSProperties = {
    backgroundColor: '#ffffff',
    borderRadius: '0.5rem',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    padding: '1.5rem',
  }

  // Format time ago
  const formatTimeAgo = (date: string | Date): string => {
    const now = new Date()
    const past = typeof date === 'string' ? new Date(date) : date
    const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000)

    if (diffInSeconds < 60) return 'just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`
    return `${Math.floor(diffInSeconds / 604800)} weeks ago`
  }

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true)
        setError(null)

        // Fetch all data with small delays to avoid rate limiting
        // Stagger requests slightly to reduce simultaneous load
        const jobsRes = await jobsService.getJobs({ limit: 1000 }) // Get all jobs once
        await new Promise(resolve => setTimeout(resolve, 100)) // Small delay
        
        const [cvsRes, candidatesRes, interviewsRes] = await Promise.all([
          cvsService.getCVs(),
          candidatesService.getCandidates({ limit: 1000 }),
          interviewsService.getInterviews({ limit: 1000 }),
        ])

        // Extract data
        const allJobs = Array.isArray(jobsRes.data) 
          ? jobsRes.data 
          : jobsRes.data.jobs || []
        const activeJobs = allJobs.filter(job => job.status === 'ACTIVE')

        const cvs = Array.isArray(cvsRes.data)
          ? cvsRes.data
          : cvsRes.data.cvs || []
        const cvsAnalyzed = cvs.filter(cv => cv.status === 'ANALYZED').length

        const candidates = Array.isArray(candidatesRes.data)
          ? candidatesRes.data
          : candidatesRes.data.candidates || []

        const interviews = Array.isArray(interviewsRes.data)
          ? interviewsRes.data
          : interviewsRes.data.interviews || []

        setStats({
          activeJobs: activeJobs.length,
          cvsAnalyzed,
          candidates: candidates.length,
          interviews: interviews.length,
        })

        // Build recent activity
        const activities: Activity[] = []

        // Recent CVs (last 10)
        const recentCVs = [...cvs]
          .sort((a, b) => {
            const dateA = a.uploadedAt || a.createdAt || ''
            const dateB = b.uploadedAt || b.createdAt || ''
            return new Date(dateB).getTime() - new Date(dateA).getTime()
          })
          .slice(0, 5)

        recentCVs.forEach(cv => {
          const candidateName = typeof cv.candidateId === 'object' ? cv.candidateId.name : 'Unknown'
          const jobTitle = cv.jobId && typeof cv.jobId === 'object' ? cv.jobId.title : 'No Job'
          const date = cv.uploadedAt || cv.createdAt || ''
          activities.push({
            type: 'CV Uploaded',
            candidate: candidateName,
            job: jobTitle,
            time: formatTimeAgo(date),
            timestamp: new Date(date).getTime(),
          })
        })

        // Recent Interviews (last 10)
        const recentInterviews = [...interviews]
          .sort((a, b) => {
            const dateA = a.createdAt || ''
            const dateB = b.createdAt || ''
            return new Date(dateB).getTime() - new Date(dateA).getTime()
          })
          .slice(0, 5)

        recentInterviews.forEach(interview => {
          const candidateName = typeof interview.candidateId === 'object' 
            ? interview.candidateId.name 
            : 'Unknown'
          const jobTitle = interview.jobId && typeof interview.jobId === 'object'
            ? interview.jobId.title
            : 'No Job'
          const date = interview.createdAt || ''
          activities.push({
            type: 'Interview Scheduled',
            candidate: candidateName,
            job: jobTitle,
            time: formatTimeAgo(date),
            timestamp: new Date(date).getTime(),
          })
        })

        // Recent Jobs (last 5) - use already fetched allJobs
        const recentJobs = [...allJobs]
          .sort((a, b) => {
            const dateA = a.createdAt || a.postedDate || ''
            const dateB = b.createdAt || b.postedDate || ''
            return new Date(dateB).getTime() - new Date(dateA).getTime()
          })
          .slice(0, 3)

        recentJobs.forEach(job => {
          activities.push({
            type: 'Job Posted',
            candidate: 'N/A',
            job: job.title,
            time: formatTimeAgo(job.createdAt || job.postedDate || ''),
            timestamp: new Date(job.createdAt || job.postedDate || '').getTime(),
          })
        })

        // Sort activities by timestamp and take most recent 10
        activities.sort((a, b) => b.timestamp - a.timestamp)
        setRecentActivity(activities.slice(0, 10))

        // Calculate quick stats
        const totalCVs = cvs.length
        const analyzedCVs = cvsAnalyzed
        const cvProcessingRate = totalCVs > 0 ? Math.round((analyzedCVs / totalCVs) * 100) : 0

        const totalInterviews = interviews.length
        const completedInterviews = interviews.filter(i => i.status === 'COMPLETED').length
        const interviewCompletionRate = totalInterviews > 0 
          ? Math.round((completedInterviews / totalInterviews) * 100) 
          : 0

        const hiredCandidates = candidates.filter(c => c.status === 'HIRED').length
        const totalCandidates = candidates.length
        const hiringRate = totalCandidates > 0 
          ? Math.round((hiredCandidates / totalCandidates) * 100) 
          : 0

        setQuickStats({
          hiringRate,
          cvProcessing: cvProcessingRate,
          interviewCompletion: interviewCompletionRate,
        })
      } catch (err: any) {
        console.error('Error fetching dashboard data:', err)
        
        // Handle rate limiting specifically
        if (err.response?.status === 429) {
          setError('Too many requests. Please wait a moment and refresh the page.')
        } else {
          setError(err.response?.data?.error || err.message || 'Failed to load dashboard data')
        }
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboardData()
  }, [])

  const statsData = [
    { name: 'Active Jobs', value: stats.activeJobs.toString(), icon: FiBriefcase, color: '#2563eb', bgColor: '#eff6ff' },
    { name: 'CVs Analyzed', value: stats.cvsAnalyzed.toString(), icon: FiFileText, color: '#10b981', bgColor: '#ecfdf5' },
    { name: 'Candidates', value: stats.candidates.toString(), icon: FiUsers, color: '#8b5cf6', bgColor: '#f5f3ff' },
    { name: 'Interviews', value: stats.interviews.toString(), icon: FiCalendar, color: '#f59e0b', bgColor: '#fffbeb' },
  ]

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#111827', marginBottom: '0.5rem' }}>
          Dashboard
        </h1>
        <p style={{ fontSize: '1rem', color: '#6b7280' }}>
          Welcome back! Here's what's happening with your hiring process.
        </p>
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
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <span>{error}</span>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '0.5rem 1rem',
              border: '1px solid #991b1b',
              borderRadius: '0.375rem',
              backgroundColor: '#ffffff',
              color: '#991b1b',
              fontSize: '0.875rem',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Stats Grid */}
      {isLoading ? (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
          gap: '1.5rem',
          marginBottom: '2rem'
        }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} style={statCardStyle}>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: '0.875rem', fontWeight: 500, color: '#6b7280', marginBottom: '0.5rem' }}>
                  Loading...
                </p>
                <p style={{ fontSize: '2rem', fontWeight: 700, color: '#111827' }}>
                  --
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
          gap: '1.5rem',
          marginBottom: '2rem'
        }}>
          {statsData.map((stat) => {
            const Icon = stat.icon
            return (
              <div key={stat.name} style={statCardStyle}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.875rem', fontWeight: 500, color: '#6b7280', marginBottom: '0.5rem' }}>
                    {stat.name}
                  </p>
                  <p style={{ fontSize: '2rem', fontWeight: 700, color: '#111827' }}>
                    {stat.value}
                  </p>
                </div>
                <div style={{
                  width: '3rem',
                  height: '3rem',
                  borderRadius: '0.5rem',
                  backgroundColor: stat.bgColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Icon style={{ width: '1.5rem', height: '1.5rem', color: stat.color }} />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Content Grid */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', 
        gap: '1.5rem',
        marginBottom: '2rem'
      }}>
        {/* Recent Activity */}
        <div style={sectionCardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#111827' }}>
              Recent Activity
            </h2>
            <FiClock style={{ width: '1.25rem', height: '1.25rem', color: '#6b7280' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {isLoading ? (
              <p style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'center', padding: '2rem' }}>
                Loading recent activity...
              </p>
            ) : recentActivity.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'center', padding: '2rem' }}>
                No recent activity
              </p>
            ) : (
              recentActivity.map((activity, index) => (
                <div 
                  key={index}
                  style={{
                    padding: '1rem',
                    backgroundColor: '#f9fafb',
                    borderRadius: '0.5rem',
                    borderLeft: '3px solid #2563eb',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.25rem' }}>
                    <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#111827' }}>
                      {activity.type}
                    </p>
                    <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                      {activity.time}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>
                    <strong>{activity.candidate}</strong> - {activity.job}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div style={sectionCardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#111827' }}>
              Quick Stats
            </h2>
            <FiTrendingUp style={{ width: '1.25rem', height: '1.25rem', color: '#6b7280' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Hiring Rate</span>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#10b981' }}>
                  {isLoading ? '--' : `${quickStats.hiringRate}%`}
                </span>
              </div>
              <div style={{ 
                width: '100%', 
                height: '0.5rem', 
                backgroundColor: '#e5e7eb', 
                borderRadius: '0.25rem',
                overflow: 'hidden'
              }}>
                <div style={{ 
                  width: isLoading ? '0%' : `${quickStats.hiringRate}%`, 
                  height: '100%', 
                  backgroundColor: '#10b981',
                  borderRadius: '0.25rem',
                  transition: 'width 0.3s ease',
                }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>CV Processing</span>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563eb' }}>
                  {isLoading ? '--' : `${quickStats.cvProcessing}%`}
                </span>
              </div>
              <div style={{ 
                width: '100%', 
                height: '0.5rem', 
                backgroundColor: '#e5e7eb', 
                borderRadius: '0.25rem',
                overflow: 'hidden'
              }}>
                <div style={{ 
                  width: isLoading ? '0%' : `${quickStats.cvProcessing}%`, 
                  height: '100%', 
                  backgroundColor: '#2563eb',
                  borderRadius: '0.25rem',
                  transition: 'width 0.3s ease',
                }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Interview Completion</span>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#f59e0b' }}>
                  {isLoading ? '--' : `${quickStats.interviewCompletion}%`}
                </span>
              </div>
              <div style={{ 
                width: '100%', 
                height: '0.5rem', 
                backgroundColor: '#e5e7eb', 
                borderRadius: '0.25rem',
                overflow: 'hidden'
              }}>
                <div style={{ 
                  width: isLoading ? '0%' : `${quickStats.interviewCompletion}%`, 
                  height: '100%', 
                  backgroundColor: '#f59e0b',
                  borderRadius: '0.25rem',
                  transition: 'width 0.3s ease',
                }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '1.5rem'
      }}>
        <div 
          style={{
            ...sectionCardStyle,
            border: '2px dashed #d1d5db',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onClick={() => navigate(ROUTES.JOBS)}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#2563eb'
            e.currentTarget.style.backgroundColor = '#f9fafb'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = '#d1d5db'
            e.currentTarget.style.backgroundColor = '#ffffff'
          }}
        >
          <FiBriefcase style={{ width: '2rem', height: '2rem', color: '#6b7280', margin: '0 auto 0.5rem' }} />
          <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#111827' }}>Post New Job</p>
        </div>
        <div 
          style={{
            ...sectionCardStyle,
            border: '2px dashed #d1d5db',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onClick={() => navigate(ROUTES.CVS)}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#2563eb'
            e.currentTarget.style.backgroundColor = '#f9fafb'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = '#d1d5db'
            e.currentTarget.style.backgroundColor = '#ffffff'
          }}
        >
          <FiFileText style={{ width: '2rem', height: '2rem', color: '#6b7280', margin: '0 auto 0.5rem' }} />
          <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#111827' }}>Upload CV</p>
        </div>
        <div 
          style={{
            ...sectionCardStyle,
            border: '2px dashed #d1d5db',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onClick={() => navigate(ROUTES.INTERVIEWS)}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#2563eb'
            e.currentTarget.style.backgroundColor = '#f9fafb'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = '#d1d5db'
            e.currentTarget.style.backgroundColor = '#ffffff'
          }}
        >
          <FiCalendar style={{ width: '2rem', height: '2rem', color: '#6b7280', margin: '0 auto 0.5rem' }} />
          <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#111827' }}>Schedule Interview</p>
        </div>
      </div>
    </div>
  )
}

export default Dashboard

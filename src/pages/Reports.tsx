import { useState, useEffect } from 'react'
import { FiDownload, FiBarChart2, FiTrendingUp, FiTrendingDown, FiUsers, FiBriefcase, FiCalendar, FiFileText } from 'react-icons/fi'
import { jobsService } from '../services/jobs.service'
import { cvsService } from '../services/cvs.service'
import { candidatesService } from '../services/candidates.service'
import { interviewsService } from '../services/interviews.service'
import { reportsService } from '../services/reports.service'
import type { Job } from '../services/jobs.service'
import type { CV } from '../services/cvs.service'
import type { Candidate } from '../services/candidates.service'
import type { Interview } from '../services/interviews.service'
import type { Report } from '../services/reports.service'

interface HiringMetric {
  month: string
  applications: number
  interviews: number
  hires: number
}

interface TopJob {
  title: string
  applications: number
  interviews: number
  hires: number
}

const Reports = () => {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState({
    totalApplications: 0,
    activeJobs: 0,
    interviewsScheduled: 0,
    candidatesHired: 0,
    previousApplications: 0,
    previousActiveJobs: 0,
    previousInterviews: 0,
    previousHired: 0,
  })
  const [hiringMetrics, setHiringMetrics] = useState<HiringMetric[]>([])
  const [topJobs, setTopJobs] = useState<TopJob[]>([])
  const [reports, setReports] = useState<Report[]>([])
  const [downloadingReportId, setDownloadingReportId] = useState<string | null>(null)

  const cardStyle: React.CSSProperties = {
    backgroundColor: '#ffffff',
    borderRadius: '0.5rem',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    padding: '1.5rem',
  }

  // Calculate month metrics from data
  const calculateMonthlyMetrics = (cvs: CV[], interviews: Interview[], candidates: Candidate[]) => {
    const now = new Date()
    const months: HiringMetric[] = []
    
    // Get last 6 months
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const nextMonthDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 1)
      const monthName = monthDate.toLocaleDateString('en-US', { month: 'short' })
      
      // Filter CVs uploaded in this month
      const monthCVs = cvs.filter(cv => {
        const uploadDate = cv.uploadedAt || cv.createdAt
        if (!uploadDate) return false
        const date = new Date(uploadDate)
        return date >= monthDate && date < nextMonthDate
      })
      
      // Filter interviews scheduled in this month
      const monthInterviews = interviews.filter(interview => {
        const interviewDate = interview.createdAt || interview.date
        if (!interviewDate) return false
        const date = new Date(interviewDate)
        return date >= monthDate && date < nextMonthDate
      })
      
      // Filter candidates hired in this month
      const monthHires = candidates.filter(candidate => {
        if (candidate.status !== 'HIRED') return false
        const hireDate = candidate.updatedAt || candidate.createdAt
        if (!hireDate) return false
        const date = new Date(hireDate)
        return date >= monthDate && date < nextMonthDate
      })
      
      months.push({
        month: monthName,
        applications: monthCVs.length,
        interviews: monthInterviews.length,
        hires: monthHires.length,
      })
    }
    
    return months
  }

  // Calculate top performing jobs
  const calculateTopJobs = (jobs: Job[], cvs: CV[], interviews: Interview[], candidates: Candidate[]) => {
    const jobStats: { [key: string]: { title: string; applications: number; interviews: number; hires: number } } = {}
    
    // Count applications (CVs) per job
    cvs.forEach(cv => {
      const jobId = typeof cv.jobId === 'object' ? cv.jobId._id : cv.jobId
      if (jobId) {
        if (!jobStats[jobId]) {
          const job = jobs.find(j => j._id === jobId)
          jobStats[jobId] = {
            title: job?.title || 'Unknown Job',
            applications: 0,
            interviews: 0,
            hires: 0,
          }
        }
        jobStats[jobId].applications++
      }
    })
    
    // Count interviews per job
    interviews.forEach(interview => {
      const jobId = typeof interview.jobId === 'object' ? interview.jobId._id : interview.jobId
      if (jobId && jobStats[jobId]) {
        jobStats[jobId].interviews++
      }
    })
    
    // Count hires per job
    candidates.forEach(candidate => {
      if (candidate.status === 'HIRED' && candidate.jobId) {
        const jobId = candidate.jobId
        if (jobStats[jobId]) {
          jobStats[jobId].hires++
        }
      }
    })
    
    // Convert to array and sort by applications
    return Object.values(jobStats)
      .sort((a, b) => b.applications - a.applications)
      .slice(0, 4)
  }

  // Fetch reports data
  useEffect(() => {
    const fetchReportsData = async () => {
      try {
        setIsLoading(true)
        setError(null)

        // Fetch all data in parallel
        const [jobsRes, cvsRes, candidatesRes, interviewsRes, reportsRes] = await Promise.all([
          jobsService.getJobs({ limit: 1000 }),
          cvsService.getCVs(),
          candidatesService.getCandidates({ limit: 1000 }),
          interviewsService.getInterviews({ limit: 1000 }),
          reportsService.getReports({ limit: 10 }),
        ])

        // Extract data
        const allJobs = Array.isArray(jobsRes.data) ? jobsRes.data : jobsRes.data.jobs || []
        const activeJobs = allJobs.filter(job => job.status === 'ACTIVE')
        
        const cvs = Array.isArray(cvsRes.data) ? cvsRes.data : cvsRes.data.cvs || []
        const candidates = Array.isArray(candidatesRes.data) 
          ? candidatesRes.data 
          : candidatesRes.data.candidates || []
        const interviews = Array.isArray(interviewsRes.data)
          ? interviewsRes.data
          : interviewsRes.data.interviews || []
        
        const reportsList = Array.isArray(reportsRes.data)
          ? reportsRes.data
          : reportsRes.data.reports || []

        // Calculate current stats
        const totalApplications = cvs.length
        const interviewsScheduled = interviews.filter(i => 
          i.status === 'SCHEDULED' || i.status === 'RESCHEDULED'
        ).length
        const candidatesHired = candidates.filter(c => c.status === 'HIRED').length

        // Calculate previous period stats (last 30 days vs previous 30 days)
        const now = new Date()
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)

        const currentPeriodCVs = cvs.filter(cv => {
          const date = new Date(cv.uploadedAt || cv.createdAt || '')
          return date >= thirtyDaysAgo
        })
        const previousPeriodCVs = cvs.filter(cv => {
          const date = new Date(cv.uploadedAt || cv.createdAt || '')
          return date >= sixtyDaysAgo && date < thirtyDaysAgo
        })

        const currentPeriodJobs = activeJobs.filter(job => {
          const date = new Date(job.createdAt || job.postedDate || '')
          return date >= thirtyDaysAgo
        })
        const previousPeriodJobs = activeJobs.filter(job => {
          const date = new Date(job.createdAt || job.postedDate || '')
          return date >= sixtyDaysAgo && date < thirtyDaysAgo
        })

        const currentPeriodInterviews = interviews.filter(i => {
          const date = new Date(i.createdAt || i.date || '')
          return date >= thirtyDaysAgo
        })
        const previousPeriodInterviews = interviews.filter(i => {
          const date = new Date(i.createdAt || i.date || '')
          return date >= sixtyDaysAgo && date < thirtyDaysAgo
        })

        const currentPeriodHired = candidates.filter(c => {
          if (c.status !== 'HIRED') return false
          const date = new Date(c.updatedAt || c.createdAt || '')
          return date >= thirtyDaysAgo
        })
        const previousPeriodHired = candidates.filter(c => {
          if (c.status !== 'HIRED') return false
          const date = new Date(c.updatedAt || c.createdAt || '')
          return date >= sixtyDaysAgo && date < thirtyDaysAgo
        })

        setStats({
          totalApplications: totalApplications,
          activeJobs: activeJobs.length,
          interviewsScheduled,
          candidatesHired,
          previousApplications: previousPeriodCVs.length,
          previousActiveJobs: previousPeriodJobs.length,
          previousInterviews: previousPeriodInterviews.length,
          previousHired: previousPeriodHired.length,
        })

        // Calculate monthly metrics
        const monthlyMetrics = calculateMonthlyMetrics(cvs, interviews, candidates)
        setHiringMetrics(monthlyMetrics)

        // Calculate top jobs
        const topJobsData = calculateTopJobs(allJobs, cvs, interviews, candidates)
        setTopJobs(topJobsData)

        // Set reports
        setReports(reportsList)
      } catch (err: any) {
        console.error('Error fetching reports data:', err)
        setError(err.response?.data?.error || 'Failed to load reports data')
      } finally {
        setIsLoading(false)
      }
    }

    fetchReportsData()
  }, [])

  // Calculate change percentage
  const calculateChange = (current: number, previous: number): { value: string; trend: 'up' | 'down' } => {
    if (previous === 0) {
      return current > 0 ? { value: `+${current}`, trend: 'up' } : { value: '0', trend: 'up' }
    }
    const change = ((current - previous) / previous) * 100
    if (change > 0) {
      return { value: `+${change.toFixed(0)}%`, trend: 'up' }
    } else if (change < 0) {
      return { value: `${change.toFixed(0)}%`, trend: 'down' }
    }
    return { value: '0%', trend: 'up' }
  }

  const handleGenerateReport = async () => {
    try {
      const response = await reportsService.generateReport({
        name: `Report - ${new Date().toLocaleDateString()}`,
        type: 'CUSTOM',
      })
      if (response.success) {
        // Refresh reports list
        const reportsRes = await reportsService.getReports({ limit: 10 })
        const reportsList = Array.isArray(reportsRes.data)
          ? reportsRes.data
          : reportsRes.data.reports || []
        setReports(reportsList)
        alert('Report generated successfully!')
      }
    } catch (err: any) {
      console.error('Error generating report:', err)
      alert(err.response?.data?.error || 'Failed to generate report')
    }
  }

  const handleDownloadReport = async (reportId: string, reportName: string) => {
    if (!reportId) {
      alert('Report ID is missing')
      return
    }

    setDownloadingReportId(reportId)
    try {
      const blob = await reportsService.downloadReport(reportId)
      
      // Check if blob is valid
      if (!blob || blob.size === 0) {
        throw new Error('Received empty file. The report may not have been generated yet.')
      }

      // Create download link
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      
      // Determine file extension based on content type or default to PDF
      let extension = 'pdf'
      if (blob.type) {
        if (blob.type.includes('excel') || blob.type.includes('spreadsheet') || blob.type.includes('vnd.ms-excel')) {
          extension = 'xlsx'
        } else if (blob.type.includes('word') || blob.type.includes('msword')) {
          extension = 'docx'
        } else if (blob.type.includes('pdf')) {
          extension = 'pdf'
        }
      }
      
      // Sanitize filename
      const sanitizedName = reportName.replace(/[^a-z0-9\s-]/gi, '_').replace(/\s+/g, '_')
      a.download = `${sanitizedName}.${extension}`
      
      // Trigger download
      document.body.appendChild(a)
      a.click()
      
      // Cleanup
      setTimeout(() => {
        window.URL.revokeObjectURL(url)
        if (document.body.contains(a)) {
          document.body.removeChild(a)
        }
      }, 100)
    } catch (err: any) {
      console.error('Error downloading report:', err)
      const errorMessage = err.message || err.response?.data?.error || 'Failed to download report. The file may not be available yet. Please try generating the report again.'
      alert(errorMessage)
    } finally {
      setDownloadingReportId(null)
    }
  }

  const applicationsChange = calculateChange(stats.totalApplications, stats.previousApplications)
  const jobsChange = calculateChange(stats.activeJobs, stats.previousActiveJobs)
  const interviewsChange = calculateChange(stats.interviewsScheduled, stats.previousInterviews)
  const hiredChange = calculateChange(stats.candidatesHired, stats.previousHired)

  const statsData = [
    { 
      label: 'Total Applications', 
      value: stats.totalApplications.toString(), 
      change: applicationsChange.value, 
      trend: applicationsChange.trend, 
      icon: FiFileText 
    },
    { 
      label: 'Active Jobs', 
      value: stats.activeJobs.toString(), 
      change: jobsChange.value, 
      trend: jobsChange.trend, 
      icon: FiBriefcase 
    },
    { 
      label: 'Interviews Scheduled', 
      value: stats.interviewsScheduled.toString(), 
      change: interviewsChange.value, 
      trend: interviewsChange.trend, 
      icon: FiCalendar 
    },
    { 
      label: 'Candidates Hired', 
      value: stats.candidatesHired.toString(), 
      change: hiredChange.value, 
      trend: hiredChange.trend, 
      icon: FiUsers 
    },
  ]

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#111827', marginBottom: '0.25rem' }}>
            Reports
          </h1>
          <p style={{ fontSize: '1rem', color: '#6b7280' }}>
            Analytics and insights for your hiring process
          </p>
        </div>
        <button
          onClick={handleGenerateReport}
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '0.75rem 1.5rem',
            border: '1px solid #d1d5db',
            borderRadius: '0.5rem',
            backgroundColor: '#ffffff',
            color: '#374151',
            fontSize: '0.875rem',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#f9fafb'
            e.currentTarget.style.borderColor = '#9ca3af'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#ffffff'
            e.currentTarget.style.borderColor = '#d1d5db'
          }}
        >
          <FiDownload style={{ marginRight: '0.5rem', width: '1.25rem', height: '1.25rem' }} />
          Generate Report
        </button>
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

      {/* Stats Grid */}
      {isLoading ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2rem',
        }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} style={cardStyle}>
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>
                Loading...
              </p>
              <p style={{ fontSize: '2rem', fontWeight: 700, color: '#111827' }}>
                --
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2rem',
        }}>
          {statsData.map((stat) => {
            const Icon = stat.icon
            const TrendIcon = stat.trend === 'up' ? FiTrendingUp : FiTrendingDown
            return (
              <div key={stat.label} style={cardStyle}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <div style={{
                    width: '3rem',
                    height: '3rem',
                    borderRadius: '0.5rem',
                    backgroundColor: '#eff6ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Icon style={{ width: '1.5rem', height: '1.5rem', color: '#2563eb' }} />
                  </div>
                  <span style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: stat.trend === 'up' ? '#10b981' : '#ef4444',
                  }}>
                    <TrendIcon style={{ width: '1rem', height: '1rem' }} />
                    {stat.change}
                  </span>
                </div>
                <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>
                  {stat.label}
                </p>
                <p style={{ fontSize: '2rem', fontWeight: 700, color: '#111827' }}>
                  {stat.value}
                </p>
              </div>
            )
          })}
        </div>
      )}

      {/* Charts Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
        gap: '1.5rem',
        marginBottom: '2rem',
      }}>
        {/* Hiring Trends */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#111827' }}>
              Hiring Trends
            </h2>
            <FiBarChart2 style={{ width: '1.5rem', height: '1.5rem', color: '#2563eb' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {isLoading ? (
              <p style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'center', padding: '2rem' }}>
                Loading hiring trends...
              </p>
            ) : hiringMetrics.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'center', padding: '2rem' }}>
                No data available
              </p>
            ) : (
              hiringMetrics.map((metric, index) => {
                const maxValue = Math.max(...hiringMetrics.map(m => Math.max(m.applications, m.interviews, m.hires)), 1)
                const appWidth = maxValue > 0 ? (metric.applications / maxValue) * 100 : 0
                const intWidth = maxValue > 0 ? (metric.interviews / maxValue) * 100 : 0
                const hireWidth = maxValue > 0 ? (metric.hires / maxValue) * 100 : 0
                return (
                  <div key={index}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.875rem', fontWeight: 500, color: '#111827' }}>{metric.month}</span>
                      <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                        {metric.applications} apps • {metric.interviews} int • {metric.hires} hires
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.25rem', height: '1.5rem' }}>
                      <div style={{
                        width: `${appWidth}%`,
                        backgroundColor: '#2563eb',
                        borderRadius: '0.25rem 0 0 0.25rem',
                        minWidth: appWidth > 0 ? '2px' : '0',
                      }} />
                      <div style={{
                        width: `${intWidth}%`,
                        backgroundColor: '#10b981',
                        minWidth: intWidth > 0 ? '2px' : '0',
                      }} />
                      <div style={{
                        width: `${hireWidth}%`,
                        backgroundColor: '#f59e0b',
                        borderRadius: '0 0.25rem 0.25rem 0',
                        minWidth: hireWidth > 0 ? '2px' : '0',
                      }} />
                    </div>
                  </div>
                )
              })
            )}
          </div>
          <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '0.75rem', height: '0.75rem', borderRadius: '0.125rem', backgroundColor: '#2563eb' }} />
              <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Applications</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '0.75rem', height: '0.75rem', borderRadius: '0.125rem', backgroundColor: '#10b981' }} />
              <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Interviews</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '0.75rem', height: '0.75rem', borderRadius: '0.125rem', backgroundColor: '#f59e0b' }} />
              <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Hires</span>
            </div>
          </div>
        </div>

        {/* Top Performing Jobs */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#111827' }}>
              Top Performing Jobs
            </h2>
            <FiBriefcase style={{ width: '1.5rem', height: '1.5rem', color: '#10b981' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {isLoading ? (
              <p style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'center', padding: '2rem' }}>
                Loading top jobs...
              </p>
            ) : topJobs.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'center', padding: '2rem' }}>
                No job data available
              </p>
            ) : (
              topJobs.map((job, index) => {
                const conversionRate = job.applications > 0 ? (job.hires / job.applications) * 100 : 0
                return (
                  <div key={index} style={{
                    padding: '1rem',
                    backgroundColor: '#f9fafb',
                    borderRadius: '0.5rem',
                  }}>
                    <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '0.75rem' }}>
                      {job.title}
                    </h3>
                    <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      <span><strong style={{ color: '#111827' }}>{job.applications}</strong> Applications</span>
                      <span><strong style={{ color: '#111827' }}>{job.interviews}</strong> Interviews</span>
                      <span><strong style={{ color: '#111827' }}>{job.hires}</strong> Hires</span>
                    </div>
                    <div style={{
                      marginTop: '0.75rem',
                      width: '100%',
                      height: '0.5rem',
                      backgroundColor: '#e5e7eb',
                      borderRadius: '0.25rem',
                      overflow: 'hidden',
                    }}>
                      <div style={{
                        width: `${conversionRate}%`,
                        height: '100%',
                        backgroundColor: '#10b981',
                        borderRadius: '0.25rem',
                      }} />
                    </div>
                    <p style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#6b7280' }}>
                      Conversion Rate: {conversionRate.toFixed(1)}%
                    </p>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>

      {/* Recent Reports */}
      <div style={cardStyle}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#111827', marginBottom: '1.5rem' }}>
          Recent Reports
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {isLoading ? (
            <p style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'center', padding: '2rem' }}>
              Loading reports...
            </p>
          ) : reports.length === 0 ? (
            <p style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'center', padding: '2rem' }}>
              No reports generated yet. Click "Generate Report" to create one.
            </p>
          ) : (
            reports.map((report) => (
              <div
                key={report._id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem',
                  backgroundColor: '#f9fafb',
                  borderRadius: '0.5rem',
                  border: '1px solid #e5e7eb',
                }}
              >
                <div>
                  <p style={{ fontSize: '0.875rem', fontWeight: 500, color: '#111827', marginBottom: '0.25rem' }}>
                    {report.name}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                    Generated on {report.generatedAt 
                      ? new Date(report.generatedAt).toLocaleDateString() 
                      : report.createdAt 
                        ? new Date(report.createdAt).toLocaleDateString() 
                        : 'Unknown date'} • {report.type}
                  </p>
                </div>
                <button
                  onClick={() => report._id && handleDownloadReport(report._id, report.name)}
                  disabled={downloadingReportId === report._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0.5rem 1rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    backgroundColor: '#ffffff',
                    cursor: downloadingReportId === report._id ? 'not-allowed' : 'pointer',
                    color: '#374151',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    opacity: downloadingReportId === report._id ? 0.6 : 1,
                  }}
                >
                  <FiDownload style={{ marginRight: '0.5rem', width: '1rem', height: '1rem' }} />
                  {downloadingReportId === report._id ? 'Downloading...' : 'Download'}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default Reports

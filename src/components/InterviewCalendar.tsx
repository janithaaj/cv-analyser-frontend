import { useMemo } from 'react'
import { Calendar, dateFnsLocalizer } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import enUS from 'date-fns/locale/en-US'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import type { Interview } from '../services/interviews.service'
import type { Candidate } from '../services/candidates.service'
import type { Job } from '../services/jobs.service'

interface InterviewEvent {
  id: string
  title: string
  start: Date
  end: Date
  resource: {
    interview: Interview
    candidateName: string
    jobTitle: string
  }
}

interface InterviewCalendarProps {
  interviews: Interview[]
  candidates: Candidate[]
  jobs: Job[]
  onSelectEvent?: (event: InterviewEvent) => void
}

const locales = {
  'en-US': enUS,
}

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: (date: Date) => startOfWeek(date, { weekStartsOn: 1 }),
  getDay,
  locales,
})

const InterviewCalendar = ({ interviews, candidates, jobs, onSelectEvent }: InterviewCalendarProps) => {
  const getCandidateName = (candidateId: string | { _id: string; name: string }) => {
    if (typeof candidateId === 'object' && candidateId.name) {
      return candidateId.name
    }
    const candidate = candidates.find(c => c._id === candidateId)
    return candidate?.name || 'Unknown Candidate'
  }

  const getJobTitle = (jobId?: string | { _id: string; title: string }) => {
    if (!jobId) return ''
    if (typeof jobId === 'object' && jobId.title) {
      return jobId.title
    }
    const job = jobs.find(j => j._id === jobId)
    return job?.title || ''
  }

  const events: InterviewEvent[] = useMemo(() => {
    return interviews
      .filter(interview => {
        // Only show scheduled and rescheduled interviews
        const status = interview.status?.toUpperCase()
        return status === 'SCHEDULED' || status === 'RESCHEDULED'
      })
      .map(interview => {
        const candidateName = getCandidateName(interview.candidateId)
        const jobTitle = getJobTitle(interview.jobId)
        const dateStr = interview.date
        const timeStr = interview.time
        const duration = interview.duration || 60

        // Parse date - handle both ISO strings and date-only strings
        let dateObj: Date
        if (!dateStr) {
          console.warn('Missing date for interview:', interview._id)
          return null
        }
        
        if (dateStr.includes('T')) {
          // Already a full ISO string
          dateObj = new Date(dateStr)
        } else {
          // Just a date string (YYYY-MM-DD) - parse it to avoid UTC issues
          const dateParts = dateStr.split('-')
          if (dateParts.length !== 3) {
            console.warn('Invalid date format for interview:', interview._id, dateStr)
            return null
          }
          const [year, month, day] = dateParts.map(Number)
          if (isNaN(year) || isNaN(month) || isNaN(day) || month < 1 || month > 12 || day < 1 || day > 31) {
            console.warn('Invalid date values for interview:', interview._id, dateStr, { year, month, day })
            return null
          }
          // Create date in local timezone (month is 0-indexed in JavaScript Date)
          dateObj = new Date(year, month - 1, day)
          
          // Verify the date was created correctly (handles invalid dates like Feb 30)
          if (dateObj.getFullYear() !== year || dateObj.getMonth() !== month - 1 || dateObj.getDate() !== day) {
            console.warn('Date mismatch after creation for interview:', interview._id, dateStr, {
              expected: { year, month, day },
              actual: { year: dateObj.getFullYear(), month: dateObj.getMonth() + 1, day: dateObj.getDate() }
            })
            return null
          }
        }
        
        // Validate the parsed date
        if (isNaN(dateObj.getTime())) {
          console.warn('Invalid date object for interview:', interview._id, dateStr)
          return null
        }

        // Parse time - handle HH:mm format
        let hours = 0
        let minutes = 0
        if (timeStr) {
          const timeParts = timeStr.split(':')
          hours = parseInt(timeParts[0] || '0', 10)
          minutes = parseInt(timeParts[1] || '0', 10)
        }

        // Create start datetime with proper time in local timezone
        const startDateTime = new Date(dateObj)
        startDateTime.setHours(hours, minutes, 0, 0)

        // Create end datetime by adding duration
        const endDateTime = new Date(startDateTime.getTime() + duration * 60 * 1000)

        // Validate dates
        if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
          console.warn('Invalid date/time for interview:', interview._id, dateStr, timeStr)
          return null
        }

        return {
          id: interview._id || '',
          title: `${candidateName}${jobTitle ? ` - ${jobTitle}` : ''}`,
          start: startDateTime,
          end: endDateTime,
          resource: {
            interview,
            candidateName,
            jobTitle,
          },
        }
      })
      .filter((event): event is InterviewEvent => event !== null)
  }, [interviews, candidates, jobs])

  const eventStyleGetter = (event: InterviewEvent) => {
    const status = event.resource.interview.status
    let backgroundColor = '#2563eb'
    let borderColor = '#1d4ed8'

    switch (status) {
      case 'SCHEDULED':
        backgroundColor = '#2563eb'
        borderColor = '#1d4ed8'
        break
      case 'RESCHEDULED':
        backgroundColor = '#f59e0b'
        borderColor = '#d97706'
        break
      case 'COMPLETED':
        backgroundColor = '#10b981'
        borderColor = '#059669'
        break
      case 'CANCELLED':
        backgroundColor = '#ef4444'
        borderColor = '#dc2626'
        break
    }

    return {
      style: {
        backgroundColor,
        borderColor,
        borderWidth: '2px',
        borderRadius: '4px',
        color: '#ffffff',
        padding: '2px 4px',
      },
    }
  }

  // Set default date to show current month or first interview date
  const defaultDate = useMemo(() => {
    if (events.length > 0) {
      // Use the earliest event date, or current date
      const sortedEvents = [...events].sort((a, b) => a.start.getTime() - b.start.getTime())
      return sortedEvents[0].start
    }
    return new Date()
  }, [events])

  return (
    <div style={{ height: '600px', padding: '1rem', backgroundColor: '#ffffff', borderRadius: '0.5rem' }}>
      <Calendar
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        style={{ height: '100%' }}
        eventPropGetter={eventStyleGetter}
        onSelectEvent={onSelectEvent}
        defaultDate={defaultDate}
        defaultView="month"
        views={['month', 'week', 'day', 'agenda']}
        popup
        showMultiDayTimes
        step={30}
        timeslots={2}
        min={new Date(2000, 0, 1, 0, 0, 0)}
        max={new Date(2000, 0, 1, 23, 59, 59)}
        formats={{
          timeGutterFormat: (date: Date) => format(date, 'HH:mm'),
          eventTimeRangeFormat: ({ start, end }: { start: Date; end: Date }) =>
            `${format(start, 'HH:mm')} - ${format(end, 'HH:mm')}`,
          dayFormat: (date: Date) => format(date, 'EEE M/d'),
          dayHeaderFormat: (date: Date) => format(date, 'EEEE MMMM d'),
          dayRangeHeaderFormat: ({ start, end }: { start: Date; end: Date }) =>
            `${format(start, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`,
          monthHeaderFormat: (date: Date) => format(date, 'MMMM yyyy'),
          weekdayFormat: (date: Date) => format(date, 'EEE'),
        }}
      />
    </div>
  )
}

export default InterviewCalendar


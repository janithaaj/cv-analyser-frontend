import type { Interview } from './interviews.service'

export interface GoogleCalendarEvent {
  summary: string
  description?: string
  start: {
    dateTime: string
    timeZone: string
  }
  end: {
    dateTime: string
    timeZone: string
  }
  location?: string
  attendees?: Array<{
    email: string
  }>
  conferenceData?: {
    createRequest: {
      requestId: string
      conferenceSolutionKey: {
        type: string
      }
    }
  }
}

export interface GoogleCalendarAuthResponse {
  success: boolean
  authUrl?: string
  error?: string
}

export interface GoogleCalendarSyncResponse {
  success: boolean
  eventId?: string
  eventUrl?: string
  meetLink?: string
  error?: string
}

class GoogleCalendarService {
  private readonly CLIENT_ID: string
  private readonly API_KEY: string
  private readonly DISCOVERY_DOCS = ['https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest']
  private readonly SCOPES = 'https://www.googleapis.com/auth/calendar.events'

  constructor() {
    this.CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
    this.API_KEY = import.meta.env.VITE_GOOGLE_API_KEY || ''
  }

  /**
   * Initialize Google Calendar API
   */
  async initializeGapi(): Promise<boolean> {
    return new Promise((resolve) => {
      if (window.gapi && window.gapi.client) {
        resolve(true)
        return
      }

      const script = document.createElement('script')
      script.src = 'https://apis.google.com/js/api.js'
      script.onload = () => {
        window.gapi.load('client:auth2', async () => {
          try {
            await window.gapi.client.init({
              apiKey: this.API_KEY,
              clientId: this.CLIENT_ID,
              discoveryDocs: this.DISCOVERY_DOCS,
              scope: this.SCOPES,
            })
            resolve(true)
          } catch (error) {
            console.error('Error initializing Google API:', error)
            resolve(false)
          }
        })
      }
      script.onerror = () => resolve(false)
      document.head.appendChild(script)
    })
  }

  /**
   * Check if user is signed in
   */
  isSignedIn(): boolean {
    if (!window.gapi || !window.gapi.auth2) {
      return false
    }
    const authInstance = window.gapi.auth2.getAuthInstance()
    return authInstance ? authInstance.isSignedIn.get() : false
  }

  /**
   * Sign in to Google Calendar
   */
  async signIn(): Promise<GoogleCalendarAuthResponse> {
    try {
      // Initialize Google API first
      const initialized = await this.initializeGapi()
      if (!initialized) {
        return { 
          success: false, 
          error: 'Failed to initialize Google API. Please check your API credentials (VITE_GOOGLE_CLIENT_ID and VITE_GOOGLE_API_KEY).' 
        }
      }
      
      if (!window.gapi || !window.gapi.auth2) {
        return { 
          success: false, 
          error: 'Google API not loaded. Please refresh the page and try again.' 
        }
      }

      const authInstance = window.gapi.auth2.getAuthInstance()
      if (!authInstance) {
        return { 
          success: false, 
          error: 'Auth instance not available. Please check your Google API configuration.' 
        }
      }

      // Check if already signed in
      if (authInstance.isSignedIn.get()) {
        return { success: true }
      }

      // Attempt to sign in (this will open a popup)
      const googleUser = await authInstance.signIn({
        scope: this.SCOPES
      })
      
      if (googleUser && googleUser.isSignedIn()) {
        return { success: true }
      }
      
      return { success: false, error: 'Sign-in was cancelled or failed. Please try again.' }
    } catch (error: any) {
      console.error('Error signing in:', error)
      
      // Provide more specific error messages
      if (error.error === 'popup_closed_by_user') {
        return { 
          success: false, 
          error: 'Sign-in popup was closed. Please click "Generate Google Meet Link" again and complete the sign-in process.' 
        }
      } else if (error.error === 'access_denied') {
        return { 
          success: false, 
          error: 'Access denied. Please grant calendar permissions when prompted.' 
        }
      }
      
      return { 
        success: false, 
        error: error.message || error.error || 'Failed to sign in. Please ensure popups are enabled and try again.' 
      }
    }
  }

  /**
   * Sign out from Google Calendar
   */
  async signOut(): Promise<void> {
    try {
      if (window.gapi && window.gapi.auth2) {
        const authInstance = window.gapi.auth2.getAuthInstance()
        if (authInstance) {
          await authInstance.signOut()
        }
      }
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  /**
   * Helper method to parse interview date and time
   */
  private parseInterviewDateTime(dateStr: string, timeStr: string, duration: number): { start: Date; end: Date } {
    if (!dateStr || !timeStr) {
      throw new Error('Invalid interview date or time')
    }

    // Parse date - handle both ISO strings and date-only strings
    let dateObj: Date
    if (dateStr.includes('T')) {
      // Already a full ISO string
      dateObj = new Date(dateStr)
    } else {
      // Just a date string (YYYY-MM-DD) - parse it to avoid UTC issues
      const dateParts = dateStr.split('-')
      if (dateParts.length !== 3) {
        throw new Error('Invalid date format')
      }
      const [year, month, day] = dateParts.map(Number)
      if (isNaN(year) || isNaN(month) || isNaN(day) || month < 1 || month > 12 || day < 1 || day > 31) {
        throw new Error('Invalid date values')
      }
      dateObj = new Date(year, month - 1, day) // month is 0-indexed
    }

    // Validate the parsed date
    if (isNaN(dateObj.getTime())) {
      throw new Error('Invalid date object')
    }

    // Parse time - handle HH:mm format
    let hours = 0
    let minutes = 0
    if (timeStr) {
      const timeParts = timeStr.split(':')
      hours = parseInt(timeParts[0] || '0', 10)
      minutes = parseInt(timeParts[1] || '0', 10)
      
      if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
        throw new Error('Invalid time values')
      }
    }

    // Create start datetime with proper time in local timezone
    const startDateTime = new Date(dateObj)
    startDateTime.setHours(hours, minutes, 0, 0)

    // Validate start datetime
    if (isNaN(startDateTime.getTime())) {
      throw new Error('Invalid start datetime')
    }

    // Create end datetime by adding duration
    const endDateTime = new Date(startDateTime.getTime() + duration * 60 * 1000)

    // Validate end datetime
    if (isNaN(endDateTime.getTime())) {
      throw new Error('Invalid end datetime')
    }

    return { start: startDateTime, end: endDateTime }
  }

  /**
   * Create a Google Calendar event from an interview
   */
  async createEvent(interview: Interview, candidateName: string, jobTitle?: string): Promise<GoogleCalendarSyncResponse> {
    try {
      if (!this.isSignedIn()) {
        const signInResult = await this.signIn()
        if (!signInResult.success) {
          return { success: false, error: 'Please sign in to Google Calendar first' }
        }
      }

      // Parse date and time using helper method
      const { start: startDateTime, end: endDateTime } = this.parseInterviewDateTime(
        interview.date,
        interview.time,
        interview.duration || 60
      )

      // Format for Google Calendar API (ISO 8601)
      const startTime = startDateTime.toISOString()
      const endTime = endDateTime.toISOString()

      const event: GoogleCalendarEvent = {
        summary: `Interview: ${candidateName}${jobTitle ? ` - ${jobTitle}` : ''}`,
        description: `Interview with ${candidateName}${jobTitle ? ` for ${jobTitle}` : ''}${interview.notes ? `\n\nNotes: ${interview.notes}` : ''}`,
        start: {
          dateTime: startTime,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        end: {
          dateTime: endTime,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        location: interview.location || '',
      }

      // Always create Google Meet link for VIDEO_CALL interviews
      if (interview.type === 'VIDEO_CALL') {
        // Generate a unique request ID for the conference
        const requestId = `meet-${Date.now()}-${Math.random().toString(36).substring(7)}`
        event.conferenceData = {
          createRequest: {
            requestId: requestId,
            conferenceSolutionKey: {
              type: 'hangoutsMeet'
            }
          }
        }
      }

      // Add candidate email if available
      if (typeof interview.candidateId === 'object' && interview.candidateId.email) {
        event.attendees = [
          {
            email: interview.candidateId.email,
          },
        ]
      }

      const response = await window.gapi.client.calendar.events.insert({
        calendarId: 'primary',
        resource: event,
        conferenceDataVersion: event.conferenceData ? 1 : 0,
      })

      // If we created conference data, update the location with the actual Meet link
      if (event.conferenceData && response.result.conferenceData?.entryPoints?.[0]?.uri) {
        const meetLink = response.result.conferenceData.entryPoints[0].uri
        // Update the event location with the Meet link if it's a video call
        if (interview.type === 'VIDEO_CALL') {
          event.location = meetLink
        }
      }

      return {
        success: true,
        eventId: response.result.id,
        eventUrl: response.result.htmlLink,
        meetLink: response.result.conferenceData?.entryPoints?.[0]?.uri,
      }
    } catch (error: any) {
      console.error('Error creating calendar event:', error)
      return {
        success: false,
        error: error.message || 'Failed to create calendar event',
      }
    }
  }

  /**
   * Generate Google Calendar link (without API)
   */
  generateCalendarLink(interview: Interview, candidateName: string, jobTitle?: string): string {
    try {
      // Parse date and time using helper method
      const { start: startDateTime, end: endDateTime } = this.parseInterviewDateTime(
        interview.date,
        interview.time,
        interview.duration || 60
      )

      // Format dates for Google Calendar URL (UTC format)
      const formatDate = (date: Date): string => {
        // Convert to UTC and format as YYYYMMDDTHHmmssZ
        const year = date.getUTCFullYear()
        const month = String(date.getUTCMonth() + 1).padStart(2, '0')
        const day = String(date.getUTCDate()).padStart(2, '0')
        const hour = String(date.getUTCHours()).padStart(2, '0')
        const minute = String(date.getUTCMinutes()).padStart(2, '0')
        const second = String(date.getUTCSeconds()).padStart(2, '0')
        return `${year}${month}${day}T${hour}${minute}${second}Z`
      }

      const startDate = formatDate(startDateTime)
      const endDate = formatDate(endDateTime)

      const title = encodeURIComponent(`Interview: ${candidateName}${jobTitle ? ` - ${jobTitle}` : ''}`)
      const details = encodeURIComponent(
        `Interview with ${candidateName}${jobTitle ? ` for ${jobTitle}` : ''}${interview.notes ? `\n\nNotes: ${interview.notes}` : ''}`
      )
      const location = encodeURIComponent(interview.location || '')

      return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startDate}/${endDate}&details=${details}&location=${location}`
    } catch (error: any) {
      console.error('Error generating calendar link:', error)
      throw new Error(error.message || 'Failed to generate calendar link')
    }
  }

  /**
   * Create a Google Meet link via Calendar API (requires authentication)
   * This is the only valid way to create Google Meet links
   */
  async createMeetLink(): Promise<{ success: boolean; meetLink?: string; error?: string }> {
    try {
      // Initialize Google API first
      const initialized = await this.initializeGapi()
      if (!initialized) {
        return { success: false, error: 'Failed to initialize Google API. Please check your API credentials.' }
      }

      if (!this.isSignedIn()) {
        const signInResult = await this.signIn()
        if (!signInResult.success) {
          return { 
            success: false, 
            error: signInResult.error || 'Please sign in to Google Calendar. A popup will appear - please complete the sign-in process.' 
          }
        }
      }

      // Verify gapi client is available
      if (!window.gapi || !window.gapi.client || !window.gapi.client.calendar) {
        return { success: false, error: 'Google Calendar API not loaded. Please refresh the page and try again.' }
      }

      // Create a temporary event with Google Meet
      const now = new Date()
      const endTime = new Date(now.getTime() + 60 * 60 * 1000) // 1 hour from now

      const event: GoogleCalendarEvent = {
        summary: 'Temporary Meeting - CV Analyser',
        start: {
          dateTime: now.toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        end: {
          dateTime: endTime.toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        conferenceData: {
          createRequest: {
            requestId: `meet-${Date.now()}-${Math.random().toString(36).substring(7)}`,
            conferenceSolutionKey: {
              type: 'hangoutsMeet'
            }
          }
        }
      }

      const response = await window.gapi.client.calendar.events.insert({
        calendarId: 'primary',
        resource: event,
        conferenceDataVersion: 1,
      })

      const meetLink = response.result.conferenceData?.entryPoints?.[0]?.uri
      if (meetLink) {
        // Delete the temporary event
        try {
          await window.gapi.client.calendar.events.delete({
            calendarId: 'primary',
            eventId: response.result.id,
          })
        } catch (deleteError) {
          console.warn('Could not delete temporary event:', deleteError)
          // This is not critical - the event will just remain in the calendar
        }
        return { success: true, meetLink }
      }

      return { success: false, error: 'Google Meet link was not generated. Please try again or create the link manually.' }
    } catch (error: any) {
      console.error('Error creating Meet link:', error)
      
      // Provide more specific error messages
      if (error.status === 403) {
        return { 
          success: false, 
          error: 'Permission denied. Please ensure you have granted calendar access and try again.' 
        }
      } else if (error.status === 401) {
        return { 
          success: false, 
          error: 'Authentication required. Please sign in to Google Calendar.' 
        }
      } else if (error.message?.includes('conferenceData')) {
        return { 
          success: false, 
          error: 'Google Meet is not available for this account. Please use a different video conferencing link.' 
        }
      }
      
      return { 
        success: false, 
        error: error.message || 'Failed to create Meet link. Please ensure Google Calendar API is enabled and try again.' 
      }
    }
  }
}

// Extend Window interface for gapi
declare global {
  interface Window {
    gapi: any
  }
}

export const googleCalendarService = new GoogleCalendarService()


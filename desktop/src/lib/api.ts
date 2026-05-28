import axios from 'axios'
import { useStore } from './store'

const api = axios.create({
  baseURL: 'http://localhost:8000',
})

api.interceptors.request.use((config) => {
  const token = useStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Auth
export const register = async (email: string, password: string, name: string) => {
  const { data } = await api.post('/auth/register', { email, password, full_name: name })
  return data
}

export const login = async (email: string, password: string) => {
  const { data } = await api.post('/auth/login', { email, password })
  return data
}

export const getMe = async () => {
  const { data } = await api.get('/auth/me')
  return data
}

// Resume
export const scanResume = async (file: File) => {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post('/resume/scan', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export const getResumeScans = async () => {
  const { data } = await api.get('/resume/scans')
  return data
}

// Interview
export const createSession = async (type: string) => {
  const { data } = await api.post('/interview/sessions', { type })
  return data
}

export const getSessions = async () => {
  const { data } = await api.get('/interview/sessions')
  return data
}

export const streamInterviewMessage = async (
  sessionId: string,
  message: string,
  onChunk: (text: string) => void
): Promise<void> => {
  const token = useStore.getState().token
  const response = await fetch(`http://localhost:8000/interview/sessions/${sessionId}/message`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ message }),
  })

  if (!response.body) throw new Error('No response body')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    const chunk = decoder.decode(value, { stream: true })
    // SSE format: "data: text\n\n"
    const lines = chunk.split('\n')
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const text = line.slice(6)
        if (text !== '[DONE]') {
          onChunk(text)
        }
      }
    }
  }
}

// Jobs
export const searchJobs = async (q: string, location: string, remote: boolean) => {
  const { data } = await api.get('/jobs/search', { params: { q, location, remote } })
  return data
}

export const getFeaturedJobs = async () => {
  const { data } = await api.get('/jobs/featured')
  return data
}

export const getJobIntel = async (company: string) => {
  const { data } = await api.get('/jobs/intel', { params: { company } })
  return data
}

// Applications Tracker
export const getApplications = async () => {
  const { data } = await api.get('/tracker/applications')
  return data
}

export const createApplication = async (appData: Record<string, unknown>) => {
  const { data } = await api.post('/tracker/applications', appData)
  return data
}

export const updateApplication = async (id: string, appData: Record<string, unknown>) => {
  const { data } = await api.put(`/tracker/applications/${id}`, appData)
  return data
}

export const deleteApplication = async (id: string) => {
  const { data } = await api.delete(`/tracker/applications/${id}`)
  return data
}

// Interview Tracker
export const getInterviews = async () => {
  const { data } = await api.get('/tracker/interviews')
  return data
}

export const createInterview = async (interviewData: Record<string, unknown>) => {
  const { data } = await api.post('/tracker/interviews', interviewData)
  return data
}

export const updateInterview = async (id: string, interviewData: Record<string, unknown>) => {
  const { data } = await api.put(`/tracker/interviews/${id}`, interviewData)
  return data
}

export const deleteInterview = async (id: string) => {
  const { data } = await api.delete(`/tracker/interviews/${id}`)
  return data
}

export const generateEmail = async (id: string, emailData: Record<string, unknown>) => {
  const { data } = await api.post(`/tracker/interviews/${id}/email`, emailData)
  return data
}

export const exportCSV = async () => {
  const { data } = await api.get('/tracker/interviews/export', { responseType: 'blob' })
  return data
}

// Persistence
export const getStats = async () => {
  const { data } = await api.get('/persistence/stats')
  return data
}

export const logActivity = async (type: string) => {
  const { data } = await api.post('/persistence/activity', { type })
  return data
}

export const getGoals = async () => {
  const { data } = await api.get('/persistence/goals')
  return data
}

export const updateGoals = async (goalsData: Record<string, unknown>) => {
  const { data } = await api.put('/persistence/goals', goalsData)
  return data
}

// LinkedIn
export const analyzeLinkedIn = async (text: string) => {
  const { data } = await api.post('/linkedin/analyze', { text })
  return data
}

// Networking
export const getEvents = async (city: string) => {
  const { data } = await api.get('/networking/events', { params: { city } })
  return data
}

export const getOnlineEvents = async () => {
  const { data } = await api.get('/networking/online-events')
  return data
}

// Recruiters
export const getRecruiters = async () => {
  const { data } = await api.get('/recruiters')
  return data
}

export const getMessages = async (id: string) => {
  const { data } = await api.get(`/recruiters/${id}/messages`)
  return data
}

export const sendRecruiterMessage = async (id: string, content: string) => {
  const { data } = await api.post(`/recruiters/${id}/messages`, { content })
  return data
}

export const sendIntro = async (id: string) => {
  const { data } = await api.post(`/recruiters/${id}/intro`)
  return data
}

// News
export const getNewsFeed = async (category?: string) => {
  const { data } = await api.get('/news', { params: category ? { category } : {} })
  return data
}

export default api

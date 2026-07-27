import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
  id: string
  email: string
  full_name: string
}

export interface ProfileData {
  targetRoles: string[]
  currentStatus: string
  reasonForChange: string
  industries: string[]
  experienceLevel: string
  workPreference: string
  salaryRange: string
  timeline: string
  skills: string[]
  location: string
}

interface Store {
  user: User | null
  token: string | null
  streak: number
  intention: string
  intentionSetDate: string | null
  profileData: ProfileData | null
  onboardingComplete: boolean
  setUser: (user: User, token: string) => void
  logout: () => void
  setStreak: (n: number) => void
  setIntention: (text: string) => void
  setIntentionDate: (date: string) => void
  setProfileData: (data: ProfileData) => void
  setOnboardingComplete: (v: boolean) => void
}

export const useStore = create<Store>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      streak: 0,
      intention: 'I am confidently landing my dream job at a company I love',
      intentionSetDate: null,
      profileData: null,
      onboardingComplete: false,
      setUser: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null, onboardingComplete: false, profileData: null }),
      setStreak: (n) => set({ streak: n }),
      setIntention: (text) => set({ intention: text }),
      setIntentionDate: (date) => set({ intentionSetDate: date }),
      setProfileData: (data) => set({ profileData: data }),
      setOnboardingComplete: (v) => set({ onboardingComplete: v }),
    }),
    {
      name: 'careerforge',
    }
  )
)

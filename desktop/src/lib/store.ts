import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
  id: string
  email: string
  full_name: string
}

interface Store {
  user: User | null
  token: string | null
  streak: number
  intention: string
  intentionSetDate: string | null
  setUser: (user: User, token: string) => void
  logout: () => void
  setStreak: (n: number) => void
  setIntention: (text: string) => void
  setIntentionDate: (date: string) => void
}

export const useStore = create<Store>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      streak: 0,
      intention: 'I am confidently landing my dream job at a company I love',
      intentionSetDate: null,
      setUser: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null }),
      setStreak: (n) => set({ streak: n }),
      setIntention: (text) => set({ intention: text }),
      setIntentionDate: (date) => set({ intentionSetDate: date }),
    }),
    {
      name: 'careerforge',
    }
  )
)

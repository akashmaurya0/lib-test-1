'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Page = 'dashboard' | 'students' | 'shifts' | 'seats' | 'fees' | 'attendance' | 'activity' | 'announcements' | 'settings'

interface AuthUser {
  id: string
  name: string
  email: string
  role: string
  avatar?: string | null
}

interface AppState {
  currentPage: Page
  sidebarOpen: boolean
  theme: 'light' | 'dark'
  authUser: AuthUser | null
  authToken: string | null
  searchQuery: string
  setPage: (page: Page) => void
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setTheme: (theme: 'light' | 'dark') => void
  setAuthUser: (user: AuthUser | null) => void
  setAuthToken: (token: string | null) => void
  setSearchQuery: (query: string) => void
  logout: () => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      currentPage: 'dashboard',
      sidebarOpen: false,
      theme: 'light',
      authUser: null,
      authToken: null,
      searchQuery: '',
      setPage: (page) => set({ currentPage: page }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setTheme: (theme) => {
        if (typeof document !== 'undefined') {
          document.documentElement.classList.toggle('dark', theme === 'dark')
        }
        set({ theme })
      },
      setAuthUser: (user) => set({ authUser: user }),
      setAuthToken: (token) => set({ authToken: token }),
      setSearchQuery: (query) => set({ searchQuery: query }),
      logout: () => {
        if (typeof document !== 'undefined') {
          document.documentElement.classList.remove('dark')
        }
        set({ authUser: null, authToken: null, theme: 'light', currentPage: 'dashboard' })
      },
    }),
    {
      name: 'library-app-store',
      partialize: (state) => ({
        authUser: state.authUser,
        authToken: state.authToken,
        theme: state.theme,
        currentPage: state.currentPage,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.theme === 'dark' && typeof document !== 'undefined') {
          document.documentElement.classList.add('dark')
        }
      },
    }
  )
)

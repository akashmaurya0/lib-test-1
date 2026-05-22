'use client'

import React, { Component, useEffect, useState } from 'react'
import { useAppStore, type Page } from '@/lib/store'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { AppHeader } from '@/components/layout/AppHeader'
import { LoginPage } from '@/components/auth/LoginPage'
import { DashboardPage } from '@/components/dashboard/DashboardPage'
import { StudentsPage } from '@/components/students/StudentsPage'
import { ShiftsPage } from '@/components/shifts/ShiftsPage'
import { SeatsPage } from '@/components/seats/SeatsPage'
import { FeesPage } from '@/components/fees/FeesPage'
import { AttendancePage } from '@/components/attendance/AttendancePage'
import { ActivityPage } from '@/components/activity/ActivityPage'
import { SettingsPage } from '@/components/settings/SettingsPage'
import { AnnouncementsPage } from '@/components/announcements/AnnouncementsPage'
import { AnimatePresence, motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { AlertTriangle, RefreshCw } from 'lucide-react'

// Error Boundary class component
interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="flex flex-col items-center justify-center min-h-[200px] p-8 text-center">
          <AlertTriangle className="h-10 w-10 text-destructive mb-4" />
          <h3 className="text-lg font-semibold mb-2">Something went wrong</h3>
          <p className="text-sm text-muted-foreground mb-4 max-w-md">
            {this.state.error?.message || 'An unexpected error occurred'}
          </p>
          <Button
            variant="outline"
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </div>
      )
    }
    return this.props.children
  }
}

// Page components map
const pageComponents: Record<Page, React.ComponentType> = {
  dashboard: DashboardPage,
  students: StudentsPage,
  shifts: ShiftsPage,
  seats: SeatsPage,
  fees: FeesPage,
  attendance: AttendancePage,
  activity: ActivityPage,
  announcements: AnnouncementsPage,
  settings: SettingsPage,
}

function PageContent() {
  const { currentPage, authUser, authToken, setAuthUser, setAuthToken } = useAppStore()
  // If no token, no need to check — authChecked starts true
  const [authChecked, setAuthChecked] = useState(!authToken)

  // Auth verification on mount (only if token exists)
  useEffect(() => {
    if (!authToken) return
    let cancelled = false
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then(res => {
        if (!res.ok) throw new Error('Invalid token')
        return res.json()
      })
      .then(data => {
        if (!cancelled) setAuthUser(data.admin)
      })
      .catch(() => {
        if (!cancelled) {
          setAuthUser(null)
          setAuthToken(null)
        }
      })
      .finally(() => {
        if (!cancelled) setAuthChecked(true)
      })
    return () => { cancelled = true }
  }, [authToken, setAuthUser, setAuthToken])

  // Theme sync on mount
  useEffect(() => {
    const { theme } = useAppStore.getState()
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [])

  // Show loading while checking auth
  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // Not authenticated — show login
  if (!authUser || !authToken) {
    return <LoginPage />
  }

  // Authenticated layout
  const PageComponent = pageComponents[currentPage] || DashboardPage

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <ErrorBoundary>
        <AppSidebar />
      </ErrorBoundary>

      {/* Main content area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Header */}
        <ErrorBoundary>
          <AppHeader />
        </ErrorBoundary>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6">
          <ErrorBoundary>
            <AnimatePresence mode="wait">
              <motion.div
                key={currentPage}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
              >
                <PageComponent />
              </motion.div>
            </AnimatePresence>
          </ErrorBoundary>
        </main>

        {/* Footer */}
        <footer className="mt-auto border-t bg-card/50 backdrop-blur-sm px-4 py-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} Ishika Digital Library — Library Management System</span>
            <span>v1.0.0</span>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default function Home() {
  return (
    <ErrorBoundary>
      <PageContent />
    </ErrorBoundary>
  )
}

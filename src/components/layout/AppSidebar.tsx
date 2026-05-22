'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore, type Page } from '@/lib/store'
import { LayoutDashboard, Users, Clock, Armchair, IndianRupee, ClipboardCheck, Activity, Megaphone, Settings, BookOpen, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useEffect } from 'react'

const navItems: { page: Page; label: string; icon: React.ElementType }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'students', label: 'Students', icon: Users },
  { page: 'shifts', label: 'Shifts', icon: Clock },
  { page: 'seats', label: 'Seats', icon: Armchair },
  { page: 'fees', label: 'Fees', icon: IndianRupee },
  { page: 'attendance', label: 'Attendance', icon: ClipboardCheck },
  { page: 'activity', label: 'Activity', icon: Activity },
  { page: 'announcements', label: 'Announcements', icon: Megaphone },
  { page: 'settings', label: 'Settings', icon: Settings },
]

function SidebarContent() {
  const { currentPage, setPage, setSidebarOpen, authUser } = useAppStore()

  const handleNavClick = (page: Page) => {
    setPage(page)
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false)
    }
  }

  const adminInitial = authUser?.name?.charAt(0)?.toUpperCase() || 'A'
  const adminName = authUser?.name || 'Admin'
  const adminRole = authUser?.role || 'Administrator'

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-border/50">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600">
          <BookOpen className="h-5 w-5 text-white" />
        </div>
        <span className="text-lg font-bold tracking-tight">Ishika Digital Library</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = currentPage === item.page
          return (
            <motion.button
              key={item.page}
              onClick={() => handleNavClick(item.page)}
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.98 }}
              className={cn(
                'relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active-indicator"
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-gradient-to-b from-emerald-500 to-teal-600"
                  transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                />
              )}
              {isActive && (
                <div className="absolute inset-0 rounded-lg bg-emerald-50 dark:bg-emerald-950/30" />
              )}
              <item.icon className={cn(
                'relative z-10 h-4 w-4 shrink-0',
                isActive && 'text-emerald-600 dark:text-emerald-400'
              )} />
              <span className="relative z-10">{item.label}</span>
            </motion.button>
          )
        })}
      </nav>

      {/* Footer - Admin Profile */}
      <div className="border-t border-border/50 px-3 py-4">
        <button
          onClick={() => handleNavClick('settings')}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-accent/50"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-xs font-bold text-white">
            {adminInitial}
          </div>
          <div className="flex flex-col items-start text-left min-w-0">
            <span className="text-sm font-medium truncate w-full">{adminName}</span>
            <span className="text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold">
              {adminRole}
            </span>
          </div>
        </button>
      </div>
    </div>
  )
}

export function AppSidebar() {
  const { sidebarOpen, setSidebarOpen, currentPage } = useAppStore()

  // Auto-close sidebar on page change when on mobile
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false)
    }
  }, [currentPage, setSidebarOpen])

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-card/80 backdrop-blur-xl border-r border-border/50 z-40">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -256 }}
              animate={{ x: 0 }}
              exit={{ x: -256 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed inset-y-0 left-0 z-50 w-64 bg-card/95 backdrop-blur-xl border-r border-border/50 shadow-2xl lg:hidden"
            >
              <button
                onClick={() => setSidebarOpen(false)}
                className="absolute right-3 top-4 rounded-md p-1 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

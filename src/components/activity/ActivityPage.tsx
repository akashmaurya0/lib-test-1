'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api'
import {
  User, CreditCard, Clock, BookOpen, LogIn, Key, UserCircle,
  Settings, Database, Monitor, ChevronLeft, ChevronRight, Activity, Loader2,
} from 'lucide-react'

interface ActivityLog {
  id: string
  action: string
  module: string
  details: string | null
  createdAt: string
  admin: { id: string; name: string; email: string } | null
  student: { id: string; name: string; mobile: string } | null
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

const MODULE_OPTIONS = [
  { value: 'all', label: 'All Modules' },
  { value: 'Student', label: 'Student' },
  { value: 'Shift', label: 'Shift' },
  { value: 'Payment', label: 'Payment' },
  { value: 'Attendance', label: 'Attendance' },
  { value: 'Auth', label: 'Auth' },
  { value: 'Password', label: 'Password' },
  { value: 'Profile', label: 'Profile' },
  { value: 'Settings', label: 'Settings' },
  { value: 'Backup', label: 'Backup' },
  { value: 'System', label: 'System' },
]

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'bg-emerald-500',
  UPDATE: 'bg-blue-500',
  DELETE: 'bg-red-500',
  LOGIN: 'bg-purple-500',
  PAYMENT: 'bg-amber-500',
  EXPORT: 'bg-teal-500',
  IMPORT: 'bg-orange-500',
}

const ACTION_BADGE_COLORS: Record<string, string> = {
  CREATE: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800',
  UPDATE: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800',
  DELETE: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800',
  LOGIN: 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800',
  PAYMENT: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800',
  EXPORT: 'bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400 dark:border-teal-800',
  IMPORT: 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800',
}

const MODULE_ICONS: Record<string, React.ElementType> = {
  Student: User,
  Payment: CreditCard,
  Shift: Clock,
  Attendance: BookOpen,
  Auth: LogIn,
  Password: Key,
  Profile: UserCircle,
  Settings: Settings,
  Backup: Database,
  System: Monitor,
}

function getRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (seconds < 60) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`

  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
}

export function ActivityPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 })
  const [moduleFilter, setModuleFilter] = useState<string>('all')
  const [loading, setLoading] = useState(true)

  const fetchLogs = async (page: number, module: string) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', page.toString())
      params.set('limit', '20')
      if (module && module !== 'all') {
        params.set('module', module)
      }

      const data = await api.get(`/activity-logs?${params.toString()}`) as {
        logs: ActivityLog[]
        pagination: Pagination
      }

      setLogs(data.logs)
      setPagination(data.pagination)
    } catch {
      // silently fail — activity logs are non-critical
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs(1, moduleFilter)
  }, [moduleFilter])

  const handlePageChange = (newPage: number) => {
    fetchLogs(newPage, moduleFilter)
  }

  const getModuleIcon = (mod: string): React.ElementType => {
    return MODULE_ICONS[mod] || Activity
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header with filter */}
      <motion.div variants={itemVariants}>
        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-emerald-500" />
                <h2 className="text-lg font-semibold">Activity Log</h2>
                {!loading && (
                  <Badge variant="secondary" className="text-xs">
                    {pagination.total} entries
                  </Badge>
                )}
              </div>
              <div className="w-full sm:w-64">
                <Select value={moduleFilter} onValueChange={setModuleFilter}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Filter by module" />
                  </SelectTrigger>
                  <SelectContent>
                    {MODULE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Timeline */}
      <motion.div variants={itemVariants}>
        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-0">
            <ScrollArea className="max-h-[600px]">
              <div className="p-6">
                {loading ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
                  </div>
                ) : logs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                    <Activity className="h-10 w-10 mb-3 opacity-50" />
                    <p className="text-sm">No activity logs found</p>
                  </div>
                ) : (
                  <div className="relative">
                    {/* Vertical timeline line */}
                    <div className="absolute left-5 top-0 bottom-0 w-px bg-border" />

                    <div className="space-y-1">
                      {logs.map((log, idx) => {
                        const ModuleIcon = getModuleIcon(log.module)
                        const actionColor = ACTION_COLORS[log.action] || 'bg-gray-500'
                        const badgeColor = ACTION_BADGE_COLORS[log.action] || 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700'

                        return (
                          <motion.div
                            key={log.id}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.03 }}
                            className="relative pl-14 py-4 group"
                          >
                            {/* Timeline dot */}
                            <div className={`absolute left-[14px] top-6 h-3 w-3 rounded-full ${actionColor} ring-4 ring-background z-10`} />

                            {/* Content card */}
                            <div className="rounded-lg border border-border/50 bg-card/50 p-4 hover:bg-accent/30 transition-colors">
                              <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
                                {/* Module icon + info */}
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted/80">
                                    <ModuleIcon className="h-4 w-4 text-muted-foreground" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <Badge className={`${badgeColor} border text-[10px] px-1.5 py-0`}>
                                        {log.action}
                                      </Badge>
                                      <span className="text-xs text-muted-foreground">{log.module}</span>
                                    </div>
                                    {log.details && (
                                      <p className="text-sm mt-1 break-words">{log.details}</p>
                                    )}
                                  </div>
                                </div>

                                {/* Meta info */}
                                <div className="flex flex-col items-start sm:items-end gap-1 sm:ml-auto shrink-0">
                                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                                    {getRelativeTime(log.createdAt)}
                                  </span>
                                  {log.admin && (
                                    <span className="text-xs text-muted-foreground">
                                      by {log.admin.name}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Pagination */}
            {!loading && pagination.totalPages > 1 && (
              <div className="border-t border-border/50 px-6 py-3 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                    className="h-8 gap-1"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page >= pagination.totalPages}
                    className="h-8 gap-1"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}

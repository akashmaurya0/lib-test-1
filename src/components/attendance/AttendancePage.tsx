'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { CheckCircle, XCircle, Clock, AlertTriangle, Save, CheckCheck, Users, Loader2 } from 'lucide-react'

interface AttendanceRecord {
  studentId: string
  studentName: string
  seatNumber: number | null
  shiftName: string
  status: 'Present' | 'Absent' | 'Late'
  attendanceId?: string
  changed?: boolean
}

interface Shift {
  id: string
  shiftName: string
  startTime: string
  endTime: string
  totalSeats: number
  availableSeats: number
  isActive: boolean
}

type StatusType = 'Present' | 'Absent' | 'Late'

const STATUS_CYCLE: StatusType[] = ['Present', 'Absent', 'Late']

function StatusIcon({ status }: { status: StatusType }) {
  switch (status) {
    case 'Present':
      return <CheckCircle className="h-4 w-4 text-emerald-500" />
    case 'Absent':
      return <XCircle className="h-4 w-4 text-red-500" />
    case 'Late':
      return <Clock className="h-4 w-4 text-amber-500" />
  }
}

function StatusBadge({ status }: { status: StatusType }) {
  switch (status) {
    case 'Present':
      return (
        <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800">
          Present
        </Badge>
      )
    case 'Absent':
      return <Badge variant="destructive">Absent</Badge>
    case 'Late':
      return (
        <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800">
          Late
        </Badge>
      )
  }
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
}

export function AttendancePage() {
  const today = format(new Date(), 'yyyy-MM-dd')
  const [selectedDate, setSelectedDate] = useState(today)
  const [selectedShift, setSelectedShift] = useState<string>('all')
  const [shifts, setShifts] = useState<Shift[]>([])
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)

  // Load shifts
  useEffect(() => {
    async function loadShifts() {
      try {
        const data = await api.get('/shifts') as Shift[]
        setShifts(data)
      } catch {
        toast.error('Failed to load shifts')
      }
    }
    loadShifts()
  }, [])

  // Load students + attendance for selected date/shift
  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      // Build students query
      const studentsParams = new URLSearchParams()
      studentsParams.set('isActive', 'true')
      studentsParams.set('limit', '500')
      if (selectedShift && selectedShift !== 'all') {
        studentsParams.set('shiftId', selectedShift)
      }

      const studentsData = await api.get(`/students?${studentsParams.toString()}`) as {
        students: Array<{
          id: string
          name: string
          seatNumber: number | null
          shiftId: string | null
          shift: { shiftName: string } | null
        }>
      }

      // Build attendance query
      const attendanceParams = new URLSearchParams()
      attendanceParams.set('date', selectedDate)
      attendanceParams.set('limit', '500')
      if (selectedShift && selectedShift !== 'all') {
        attendanceParams.set('shiftId', selectedShift)
      }

      const attendanceData = await api.get(`/attendance?${attendanceParams.toString()}`) as {
        attendances: Array<{
          id: string
          studentId: string
          status: string
          shiftId: string | null
          student: {
            id: string
            name: string
            shift: { shiftName: string } | null
          }
        }>
      }

      // Build a map of existing attendance by studentId
      const attendanceMap = new Map<string, { id: string; status: string }>()
      for (const att of attendanceData.attendances) {
        attendanceMap.set(att.studentId, { id: att.id, status: att.status })
      }

      // Merge students with attendance
      const merged: AttendanceRecord[] = studentsData.students.map((s) => {
        const existing = attendanceMap.get(s.id)
        return {
          studentId: s.id,
          studentName: s.name,
          seatNumber: s.seatNumber,
          shiftName: s.shift?.shiftName || 'No Shift',
          status: (existing?.status as StatusType) || 'Present',
          attendanceId: existing?.id,
          changed: false,
        }
      })

      setRecords(merged)
    } catch {
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
      setInitialLoading(false)
    }
  }, [selectedDate, selectedShift])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Toggle status: cycle through Present → Absent → Late → Present
  const toggleStatus = (studentId: string) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.studentId !== studentId) return r
        const currentIdx = STATUS_CYCLE.indexOf(r.status)
        const nextIdx = (currentIdx + 1) % STATUS_CYCLE.length
        return { ...r, status: STATUS_CYCLE[nextIdx], changed: true }
      })
    )
  }

  // Mark all present
  const markAllPresent = () => {
    setRecords((prev) =>
      prev.map((r) => ({
        ...r,
        status: 'Present' as StatusType,
        changed: true,
      }))
    )
    toast.success('All students marked as Present')
  }

  // Save all changed/new records
  const handleSave = async () => {
    const changedRecords = records.filter((r) => r.changed)
    if (changedRecords.length === 0) {
      toast.info('No changes to save')
      return
    }

    setSaving(true)
    try {
      let successCount = 0
      let errorCount = 0

      for (const record of changedRecords) {
        try {
          if (record.attendanceId) {
            // Update existing record
            await api.put(`/attendance/${record.attendanceId}`, {
              status: record.status,
            })
          } else {
            // Create new record
            const student = records.find((r) => r.studentId === record.studentId)
            const shiftObj = shifts.find((s) => s.shiftName === record.shiftName)
            await api.post('/attendance', {
              studentId: record.studentId,
              date: selectedDate,
              status: record.status,
              shiftId: shiftObj?.id || undefined,
            })
            // After creating, we need the new ID — but we can just mark changed=false
          }
          successCount++
        } catch {
          errorCount++
        }
      }

      if (errorCount === 0) {
        toast.success(`Attendance saved for ${successCount} students`)
        // Reload to get fresh data with IDs
        await loadData()
      } else {
        toast.error(`Saved ${successCount}, failed ${errorCount} records`)
        await loadData()
      }
    } catch {
      toast.error('Failed to save attendance')
    } finally {
      setSaving(false)
    }
  }

  // Computed stats
  const totalStudents = records.length
  const presentCount = records.filter((r) => r.status === 'Present').length
  const absentCount = records.filter((r) => r.status === 'Absent').length
  const lateCount = records.filter((r) => r.status === 'Late').length
  const changedCount = records.filter((r) => r.changed).length

  const statsCards = [
    {
      title: 'Total',
      value: totalStudents,
      icon: Users,
      color: 'text-foreground',
      bg: 'bg-muted/50',
    },
    {
      title: 'Present',
      value: presentCount,
      icon: CheckCircle,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-50 dark:bg-emerald-900/20',
    },
    {
      title: 'Absent',
      value: absentCount,
      icon: XCircle,
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-50 dark:bg-red-900/20',
    },
    {
      title: 'Late',
      value: lateCount,
      icon: Clock,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-50 dark:bg-amber-900/20',
    },
  ]

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    )
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statsCards.map((stat) => (
          <motion.div key={stat.title} variants={itemVariants}>
            <Card className="border-border/50 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {stat.title}
                    </p>
                    <p className="text-2xl font-bold mt-1">{stat.value}</p>
                  </div>
                  <div className={`p-2.5 rounded-xl ${stat.bg}`}>
                    <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="flex-1 min-w-0 space-y-1.5">
                <label className="text-sm font-medium text-muted-foreground">Date</label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <label className="text-sm font-medium text-muted-foreground">Shift</label>
                <Select value={selectedShift} onValueChange={setSelectedShift}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="All Shifts" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Shifts</SelectItem>
                    {shifts.map((shift) => (
                      <SelectItem key={shift.id} value={shift.id}>
                        {shift.shiftName} ({shift.startTime} - {shift.endTime})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={markAllPresent}
                  disabled={loading || records.length === 0}
                  className="h-10 gap-1.5"
                >
                  <CheckCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">Mark All Present</span>
                  <span className="sm:hidden">All Present</span>
                </Button>
                <Button
                  size="sm"
                  onClick={handleSave}
                  disabled={saving || changedCount === 0}
                  className="h-10 gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save
                  {changedCount > 0 && (
                    <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px]">
                      {changedCount}
                    </Badge>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Attendance Table */}
      <motion.div variants={itemVariants}>
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Attendance Records
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
              </div>
            ) : records.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <Users className="h-10 w-10 mb-3 opacity-50" />
                <p className="text-sm">No students found for the selected filters</p>
              </div>
            ) : (
              <div className="max-h-[500px] overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[40%]">Student</TableHead>
                      <TableHead className="w-[15%]">Seat</TableHead>
                      <TableHead className="w-[20%]">Shift</TableHead>
                      <TableHead className="w-[15%]">Status</TableHead>
                      <TableHead className="w-[10%] text-right">Toggle</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((record, idx) => (
                      <motion.tr
                        key={record.studentId}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.02 }}
                        className="border-b border-border/40 hover:bg-accent/30 transition-colors"
                      >
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <StatusIcon status={record.status} />
                            <span className="font-medium text-sm">{record.studentName}</span>
                            {record.changed && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {record.seatNumber != null ? `Seat ${record.seatNumber}` : '—'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs font-normal">
                            {record.shiftName}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={record.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleStatus(record.studentId)}
                            className="h-8 w-8 p-0 hover:bg-accent"
                          >
                            <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}

'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '@/lib/api'
import { useAppStore } from '@/lib/store'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from 'sonner'
import { Search, Plus, Download, Upload, X, Eye, Pencil, Trash2, Filter, CalendarDays, ChevronDown, ChevronUp, Loader2 } from 'lucide-react'
import { format } from 'date-fns'

const SHIFT_FEES: Record<string, number> = { Morning: 350, Noon: 350, Both: 600 }

interface Shift {
  id: string
  shiftName: string
  startTime: string
  endTime: string
  totalSeats: number
  availableSeats: number
  isActive: boolean
  _count?: { students: number }
}

interface Student {
  id: string
  name: string
  mobile: string
  seatNumber: number | null
  shiftId: string | null
  joiningDate: string
  paidMonth: string | null
  expiryDate: string | null
  address: string | null
  gender: string | null
  email: string | null
  profilePhoto: string | null
  aadhaarNumber: string | null
  feesStatus: string
  amountPaid: number
  remainingAmount: number
  totalFees: number
  notes: string | null
  isActive: boolean
  qrCode: string | null
  createdAt: string
  updatedAt: string
  shift: Shift | null
}

interface StudentListProps {
  onEdit: (student: Student) => void
  onView: (student: Student) => void
  onDelete: (student: Student) => void
  onAdd: () => void
  refreshKey: number
}

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

function getShiftBadgeColor(shiftName: string): string {
  switch (shiftName) {
    case 'Morning': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800'
    case 'Noon': return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800'
    case 'Both': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
    default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
  }
}

function getFeeStatusBadgeColor(status: string): string {
  switch (status) {
    case 'Paid': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
    case 'Unpaid': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800'
    case 'Partial': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800'
    default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
  }
}

function getNextFeeStatus(current: string): string {
  if (current === 'Unpaid') return 'Paid'
  if (current === 'Paid') return 'Unpaid'
  if (current === 'Partial') return 'Paid'
  return 'Unpaid'
}

export function StudentList({ onEdit, onView, onDelete, onAdd, refreshKey }: StudentListProps) {
  const { searchQuery, setSearchQuery } = useAppStore()

  const [students, setStudents] = useState<Student[]>([])
  const [shifts, setShifts] = useState<Shift[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 10

  // Filters
  const [shiftFilter, setShiftFilter] = useState('all')
  const [feeStatusFilter, setFeeStatusFilter] = useState('all')
  const [genderFilter, setGenderFilter] = useState('all')

  // Search
  const [localSearch, setLocalSearch] = useState(searchQuery)
  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Date grouping
  const [groupByDate, setGroupByDate] = useState(false)

  // CSV Import dialog
  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)

  // Fetch shifts for filter dropdown
  useEffect(() => {
    async function fetchShifts() {
      try {
        const data = await api.get('/shifts') as Shift[]
        setShifts(Array.isArray(data) ? data : [])
      } catch {
        // silently fail
      }
    }
    fetchShifts()
  }, [])

  // Debounced search
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(localSearch)
      setSearchQuery(localSearch)
      setPage(1)
    }, 300)
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
    }
  }, [localSearch, setSearchQuery])

  // Fetch students
  const fetchStudents = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (debouncedSearch && debouncedSearch.length >= 2) {
        params.set('search', debouncedSearch)
      }
      if (shiftFilter && shiftFilter !== 'all') {
        params.set('shiftId', shiftFilter)
      }
      if (feeStatusFilter && feeStatusFilter !== 'all') {
        params.set('feesStatus', feeStatusFilter)
      }
      if (genderFilter && genderFilter !== 'all') {
        params.set('gender', genderFilter)
      }
      params.set('page', String(page))
      params.set('limit', String(limit))

      const data = await api.get(`/students?${params.toString()}`) as {
        students: Student[]
        pagination: { page: number; limit: number; total: number; totalPages: number }
      }
      setStudents(data.students || [])
      setTotalPages(data.pagination?.totalPages || 1)
      setTotal(data.pagination?.total || 0)
    } catch {
      toast.error('Failed to fetch students')
      setStudents([])
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, shiftFilter, feeStatusFilter, genderFilter, page])

  useEffect(() => {
    fetchStudents()
  }, [fetchStudents, refreshKey])

  // Quick fee toggle
  const handleFeeToggle = async (student: Student) => {
    const nextStatus = getNextFeeStatus(student.feesStatus)
    let newAmountPaid = student.amountPaid

    if (nextStatus === 'Paid') {
      newAmountPaid = student.totalFees
    } else if (nextStatus === 'Unpaid') {
      newAmountPaid = 0
    }

    try {
      await api.put(`/students/${student.id}`, {
        feesStatus: nextStatus,
        amountPaid: newAmountPaid,
      })
      toast.success(`Fee status updated to ${nextStatus}`)
      fetchStudents()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update fee status'
      toast.error(message)
    }
  }

  // CSV Export
  const handleCSVExport = () => {
    const headers = [
      'Name', 'Mobile', 'Email', 'Gender', 'Shift', 'Seat Number',
      'Joining Date', 'Total Fees', 'Amount Paid', 'Remaining', 'Fee Status',
      'Active', 'Address', 'Aadhaar Number', 'Notes',
    ]
    const rows = students.map((s) => [
      s.name,
      s.mobile,
      s.email || '',
      s.gender || '',
      s.shift?.shiftName || '',
      s.seatNumber || '',
      s.joiningDate ? format(new Date(s.joiningDate), 'dd MMM yyyy') : '',
      s.totalFees,
      s.amountPaid,
      s.remainingAmount,
      s.feesStatus,
      s.isActive ? 'Yes' : 'No',
      s.address || '',
      s.aadhaarNumber || '',
      s.notes || '',
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ].join('\n')

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `students_${format(new Date(), 'yyyy-MM-dd')}.csv`
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    setTimeout(() => {
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    }, 200)
    toast.success('CSV exported successfully')
  }

  // CSV Import
  const handleCSVImport = async () => {
    if (!importFile) {
      toast.error('Please select a CSV file')
      return
    }

    setImporting(true)
    try {
      const text = await importFile.text()
      const lines = text.split('\n').filter((line) => line.trim())
      if (lines.length < 2) {
        toast.error('CSV file is empty or has no data rows')
        return
      }

      // Parse header
      const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, '').toLowerCase())

      let imported = 0
      let failed = 0

      for (let i = 1; i < lines.length; i++) {
        try {
          const values = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || []
          const cleanValues = values.map((v) => v.trim().replace(/^"|"$/g, ''))

          const getValue = (headerName: string) => {
            const idx = headers.indexOf(headerName.toLowerCase())
            return idx >= 0 ? cleanValues[idx] || '' : ''
          }

          const name = getValue('name')
          const mobile = getValue('mobile')
          if (!name || !mobile) {
            failed++
            continue
          }

          // Find matching shift
          const shiftName = getValue('shift')
          const matchingShift = shifts.find(
            (s) => s.shiftName.toLowerCase() === shiftName.toLowerCase()
          )

          await api.post('/students', {
            name,
            mobile,
            email: getValue('email') || undefined,
            gender: getValue('gender') || undefined,
            shiftId: matchingShift?.id || undefined,
            seatNumber: getValue('seat number') ? parseInt(getValue('seat number')) : undefined,
            totalFees: getValue('total fees') ? parseFloat(getValue('total fees')) : undefined,
            amountPaid: getValue('amount paid') ? parseFloat(getValue('amount paid')) : undefined,
            address: getValue('address') || undefined,
            aadhaarNumber: getValue('aadhaar number') || undefined,
            notes: getValue('notes') || undefined,
          })
          imported++
        } catch {
          failed++
        }
      }

      toast.success(`Imported ${imported} students${failed > 0 ? ` (${failed} failed)` : ''}`)
      setImportOpen(false)
      setImportFile(null)
      fetchStudents()
    } catch {
      toast.error('Failed to parse CSV file')
    } finally {
      setImporting(false)
    }
  }

  // Group students by joining date
  const groupedStudents = groupByDate
    ? students.reduce<Record<string, Student[]>>((acc, student) => {
        const dateKey = student.joiningDate
          ? format(new Date(student.joiningDate), 'dd MMM yyyy')
          : 'Unknown Date'
        if (!acc[dateKey]) acc[dateKey] = []
        acc[dateKey].push(student)
        return acc
      }, {})
    : null

  const charsNeeded = Math.max(0, 2 - localSearch.length)
  const isSearchActive = debouncedSearch.length >= 2

  return (
    <div className="space-y-4">
      {/* Header with Add button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">All Students</h2>
          <p className="text-sm text-muted-foreground">
            {total} student{total !== 1 ? 's' : ''} found
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCSVExport} disabled={students.length === 0}>
            <Download className="h-4 w-4 mr-1" />
            Export
          </Button>

          <Dialog open={importOpen} onOpenChange={setImportOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Upload className="h-4 w-4 mr-1" />
                Import
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Import Students from CSV</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Upload a CSV file with columns: Name, Mobile, Email, Gender, Shift, Seat Number, Total Fees, Amount Paid, Address, Aadhaar Number, Notes
                  </p>
                  <Input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                  />
                </div>
                <Button
                  onClick={handleCSVImport}
                  disabled={!importFile || importing}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white"
                >
                  {importing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    'Import Students'
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Button
            onClick={onAdd}
            size="sm"
            className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Student
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-3">
        {/* Search bar */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, mobile, email..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="pl-8 pr-8 h-9"
            />
            {localSearch && (
              <button
                onClick={() => {
                  setLocalSearch('')
                  setDebouncedSearch('')
                  setSearchQuery('')
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {isSearchActive && (
            <Badge variant="secondary" className="shrink-0 text-xs">
              Searching: &quot;{debouncedSearch}&quot;
            </Badge>
          )}
        </div>
        {localSearch.length > 0 && localSearch.length < 2 && (
          <p className="text-xs text-muted-foreground pl-1">
            Type {charsNeeded} more character{charsNeeded !== 1 ? 's' : ''} to search...
          </p>
        )}

        {/* Filters row */}
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
          <Select value={shiftFilter} onValueChange={(v) => { setShiftFilter(v); setPage(1) }}>
            <SelectTrigger className="w-[180px] h-8 text-xs">
              <SelectValue placeholder="All Shifts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Shifts</SelectItem>
              {shifts.map((shift) => (
                <SelectItem key={shift.id} value={shift.id}>
                  {shift.shiftName} (₹{SHIFT_FEES[shift.shiftName] || 0})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={feeStatusFilter} onValueChange={(v) => { setFeeStatusFilter(v); setPage(1) }}>
            <SelectTrigger className="w-[140px] h-8 text-xs">
              <SelectValue placeholder="Fee Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Expired">Expired</SelectItem>
              <SelectItem value="Paid">Paid</SelectItem>
              <SelectItem value="Unpaid">Unpaid</SelectItem>
              <SelectItem value="Partial">Partial</SelectItem>
            </SelectContent>
          </Select>

          <Select value={genderFilter} onValueChange={(v) => { setGenderFilter(v); setPage(1) }}>
            <SelectTrigger className="w-[120px] h-8 text-xs">
              <SelectValue placeholder="Gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Gender</SelectItem>
              <SelectItem value="Male">Male</SelectItem>
              <SelectItem value="Female">Female</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => setGroupByDate(!groupByDate)}
          >
            <CalendarDays className="h-3 w-3 mr-1" />
            {groupByDate ? 'Ungroup' : 'Group by Date'}
            {groupByDate ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />}
          </Button>
        </div>
      </div>

      {/* Student Table */}
      <div className="rounded-lg border bg-card">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Loading students...</span>
          </div>
        ) : students.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Search className="h-10 w-10 mb-2 opacity-40" />
            <p className="text-sm">No students found</p>
            <p className="text-xs mt-1">Try adjusting your search or filters</p>
          </div>
        ) : groupByDate && groupedStudents ? (
          <ScrollArea className="max-h-[600px]">
            {Object.entries(groupedStudents).map(([dateKey, groupStudents]) => (
              <div key={dateKey}>
                <div className="sticky top-0 z-10 bg-muted/80 backdrop-blur-sm px-4 py-2 text-xs font-semibold text-muted-foreground border-b">
                  {dateKey} ({groupStudents.length} student{groupStudents.length !== 1 ? 's' : ''})
                </div>
                <StudentTable
                  students={groupStudents}
                  onEdit={onEdit}
                  onView={onView}
                  onDelete={onDelete}
                  onFeeToggle={handleFeeToggle}
                />
              </div>
            ))}
          </ScrollArea>
        ) : (
          <StudentTable
            students={students}
            onEdit={onEdit}
            onView={onView}
            onDelete={onDelete}
            onFeeToggle={handleFeeToggle}
          />
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages} ({total} total)
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// Sub-component for the table to avoid repetition
function StudentTable({
  students,
  onEdit,
  onView,
  onDelete,
  onFeeToggle,
}: {
  students: Student[]
  onEdit: (s: Student) => void
  onView: (s: Student) => void
  onDelete: (s: Student) => void
  onFeeToggle: (s: Student) => void
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[250px]">Student</TableHead>
          <TableHead className="hidden md:table-cell">Mobile</TableHead>
          <TableHead className="hidden lg:table-cell">Joining Date</TableHead>
          <TableHead className="hidden sm:table-cell">Seat</TableHead>
          <TableHead>Shift</TableHead>
          <TableHead className="hidden md:table-cell">Fees</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <AnimatePresence>
          {students.map((student) => (
            <motion.tr
              key={student.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="group border-b transition-colors hover:bg-muted/50"
            >
              {/* Student name + avatar */}
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-xs font-semibold">
                      {student.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{student.name}</p>
                    <p className="text-xs text-muted-foreground md:hidden">{student.mobile}</p>
                  </div>
                </div>
              </TableCell>

              {/* Mobile */}
              <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                {student.mobile}
              </TableCell>

              {/* Joining Date */}
              <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                {student.joiningDate ? format(new Date(student.joiningDate), 'dd MMM yyyy') : '—'}
              </TableCell>

              {/* Seat */}
              <TableCell className="hidden sm:table-cell text-sm">
                {student.seatNumber ?? '—'}
              </TableCell>

              {/* Shift */}
              <TableCell>
                <Badge
                  variant="outline"
                  className={`text-[10px] font-medium ${getShiftBadgeColor(student.shift?.shiftName || '')}`}
                >
                  {student.shift?.shiftName || 'No Shift'}
                </Badge>
              </TableCell>

              {/* Fees */}
              <TableCell className="hidden md:table-cell">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">
                    {formatCurrency(student.amountPaid)} / {formatCurrency(student.totalFees)}
                  </span>
                  <button
                    onClick={() => onFeeToggle(student)}
                    className="cursor-pointer"
                    title="Click to toggle fee status"
                  >
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-medium ${getFeeStatusBadgeColor(student.feesStatus)}`}
                    >
                      {student.feesStatus}
                    </Badge>
                  </button>
                </div>
              </TableCell>

              {/* Status (Active/Expired) + Fee status on mobile */}
              <TableCell>
                <div className="flex flex-col gap-1">
                  <Badge
                    variant={student.isActive ? 'default' : 'secondary'}
                    className={`text-[10px] font-medium ${
                      student.isActive
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800'
                    }`}
                  >
                    {student.isActive ? 'Active' : 'Expired'}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-medium md:hidden ${getFeeStatusBadgeColor(student.feesStatus)}`}
                  >
                    {student.feesStatus}
                  </Badge>
                </div>
              </TableCell>

              {/* Actions */}
              <TableCell className="text-right">
                <TooltipProvider delayDuration={200}>
                  <div className="flex items-center justify-end gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => onView(student)}>
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>View Details</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => onEdit(student)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Edit Student</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                          onClick={() => onDelete(student)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Delete Student</TooltipContent>
                    </Tooltip>
                  </div>
                </TooltipProvider>
              </TableCell>
            </motion.tr>
          ))}
        </AnimatePresence>
      </TableBody>
    </Table>
  )
}

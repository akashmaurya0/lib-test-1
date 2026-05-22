'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { AlertCircle, Info, Loader2 } from 'lucide-react'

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

interface StudentFormProps {
  open: boolean
  onClose: () => void
  student: Student | null
  onSaved: () => void
}

const studentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  mobile: z.string().min(10, 'Mobile number must be at least 10 characters'),
  email: z.string().email('Invalid email').or(z.literal('')).optional(),
  gender: z.string().optional(),
  shiftId: z.string().min(1, 'Shift is required'),
  seatNumber: z.coerce.number().positive().optional().or(z.literal('')),
  address: z.string().optional(),
  aadhaarNumber: z.string().optional(),
  totalFees: z.coerce.number().min(0, 'Total fees must be positive').default(0),
  amountPaid: z.coerce.number().min(0, 'Amount paid must be positive').default(0),
  feesStatus: z.string().optional(),
  notes: z.string().optional(),
  isActive: z.boolean().default(true),
  joiningDate: z.string().optional(),
})

type StudentFormValues = z.infer<typeof studentSchema>

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

function getFeeStatusFromAmounts(paid: number, total: number): string {
  if (total <= 0) return 'Unpaid'
  if (paid >= total) return 'Paid'
  if (paid > 0) return 'Partial'
  return 'Unpaid'
}

export function StudentForm({ open, onClose, student, onSaved }: StudentFormProps) {
  const [shifts, setShifts] = useState<Shift[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [seatAvailability, setSeatAvailability] = useState<{
    available: number
    total: number
    occupied: number
  } | null>(null)
  const [seatError, setSeatError] = useState<string | null>(null)

  const isEditing = !!student

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      name: '',
      mobile: '',
      email: '',
      gender: '',
      shiftId: '',
      seatNumber: '',
      address: '',
      aadhaarNumber: '',
      totalFees: 0,
      amountPaid: 0,
      feesStatus: 'Unpaid',
      notes: '',
      isActive: true,
      joiningDate: new Date().toISOString().split('T')[0],
    },
  })

  // Fetch shifts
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

  // Populate form when editing
  useEffect(() => {
    if (student) {
      form.reset({
        name: student.name,
        mobile: student.mobile,
        email: student.email || '',
        gender: student.gender || '',
        shiftId: student.shiftId || '',
        seatNumber: student.seatNumber || '',
        address: student.address || '',
        aadhaarNumber: student.aadhaarNumber || '',
        totalFees: student.totalFees,
        amountPaid: student.amountPaid,
        feesStatus: student.feesStatus,
        notes: student.notes || '',
        isActive: student.isActive,
        joiningDate: student.joiningDate
          ? new Date(student.joiningDate).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
      })
    } else {
      form.reset({
        name: '',
        mobile: '',
        email: '',
        gender: '',
        shiftId: '',
        seatNumber: '',
        address: '',
        aadhaarNumber: '',
        totalFees: 0,
        amountPaid: 0,
        feesStatus: 'Unpaid',
        notes: '',
        isActive: true,
        joiningDate: new Date().toISOString().split('T')[0],
      })
    }
  }, [student, form])

  // Watch shiftId and seatNumber for availability check
  const watchedShiftId = form.watch('shiftId')
  const watchedSeatNumber = form.watch('seatNumber')
  const watchedAmountPaid = form.watch('amountPaid')
  const watchedTotalFees = form.watch('totalFees')

  // Auto-calculate totalFees when shift changes
  useEffect(() => {
    if (!isEditing && watchedShiftId) {
      const selectedShift = shifts.find((s) => s.id === watchedShiftId)
      if (selectedShift && SHIFT_FEES[selectedShift.shiftName] !== undefined) {
        form.setValue('totalFees', SHIFT_FEES[selectedShift.shiftName])
      }
    }
  }, [watchedShiftId, shifts, form, isEditing])

  // Auto-determine fee status from amounts
  useEffect(() => {
    const status = getFeeStatusFromAmounts(
      typeof watchedAmountPaid === 'number' ? watchedAmountPaid : 0,
      typeof watchedTotalFees === 'number' ? watchedTotalFees : 0
    )
    form.setValue('feesStatus', status)
  }, [watchedAmountPaid, watchedTotalFees, form])

  // Check seat availability
  useEffect(() => {
    if (!watchedShiftId) {
      setSeatAvailability(null)
      setSeatError(null)
      return
    }

    async function checkSeat() {
      try {
        const data = await api.get(`/seats?shiftId=${watchedShiftId}`) as {
          seats: { number: number; status: string; occupiedBy: { id: string; name: string; shiftName: string }[] }[]
          stats: { total: number; available: number; occupied: number }
          shift: Shift
        }
        setSeatAvailability(data.stats)

        // Check if selected seat is occupied (and not by the current student)
        if (watchedSeatNumber && typeof watchedSeatNumber === 'number') {
          const seatData = data.seats.find((s) => s.number === watchedSeatNumber)
          if (seatData && seatData.status === 'occupied') {
            const isOwnSeat = student && seatData.occupiedBy.some((o) => o.id === student.id)
            if (!isOwnSeat) {
              setSeatError(
                `Seat ${watchedSeatNumber} is occupied by ${seatData.occupiedBy.map((o) => o.name).join(', ')}`
              )
            } else {
              setSeatError(null)
            }
          } else {
            setSeatError(null)
          }
        } else {
          setSeatError(null)
        }
      } catch {
        setSeatAvailability(null)
      }
    }

    checkSeat()
  }, [watchedShiftId, watchedSeatNumber, student])

  // Quick pay buttons
  const handleQuickPay = (type: 'unpaid' | 'half' | 'full') => {
    const total = typeof watchedTotalFees === 'number' ? watchedTotalFees : 0
    if (type === 'unpaid') {
      form.setValue('amountPaid', 0)
    } else if (type === 'half') {
      form.setValue('amountPaid', Math.round(total / 2))
    } else if (type === 'full') {
      form.setValue('amountPaid', total)
    }
  }

  // Submit
  const onSubmit = async (values: StudentFormValues) => {
    setSubmitting(true)
    try {
      const payload = {
        name: values.name,
        mobile: values.mobile,
        email: values.email || undefined,
        gender: values.gender || undefined,
        shiftId: values.shiftId || undefined,
        seatNumber: values.seatNumber && typeof values.seatNumber === 'number' ? values.seatNumber : undefined,
        totalFees: values.totalFees,
        amountPaid: values.amountPaid,
        address: values.address || undefined,
        aadhaarNumber: values.aadhaarNumber || undefined,
        notes: values.notes || undefined,
        isActive: values.isActive,
        joiningDate: values.joiningDate || undefined,
      }

      if (isEditing && student) {
        await api.put(`/students/${student.id}`, payload)
        toast.success('Student updated successfully')
      } else {
        await api.post('/students', payload)
        toast.success('Student created successfully')
      }
      onSaved()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save student'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const currentFeeStatus = getFeeStatusFromAmounts(
    typeof watchedAmountPaid === 'number' ? watchedAmountPaid : 0,
    typeof watchedTotalFees === 'number' ? watchedTotalFees : 0
  )
  const remaining = Math.max(0, (typeof watchedTotalFees === 'number' ? watchedTotalFees : 0) - (typeof watchedAmountPaid === 'number' ? watchedAmountPaid : 0))

  const selectedShift = shifts.find((s) => s.id === watchedShiftId)

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Student' : 'Add New Student'}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter student name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="mobile"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mobile Number *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter mobile number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="Enter email address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Gender</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ''}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Male">Male</SelectItem>
                        <SelectItem value="Female">Female</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="joiningDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Joining Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="aadhaarNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Aadhaar Number</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter Aadhaar number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Enter address" className="resize-none" rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Separator />

            {/* Shift & Seat */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">Shift & Seat</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="shiftId"
                  render={({ field }) => (
                    <FormItem className="min-w-0">
                      <FormLabel>Shift *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select shift" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {shifts.map((shift) => (
                            <SelectItem key={shift.id} value={shift.id}>
                              {shift.shiftName} ({shift.startTime} - {shift.endTime}) — {shift.availableSeats} seats available
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="seatNumber"
                  render={({ field }) => (
                    <FormItem className="min-w-0">
                      <FormLabel>Seat Number</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="Enter seat number"
                          value={field.value || ''}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : '')}
                        />
                      </FormControl>
                      {seatError && (
                        <div className="flex items-center gap-1 text-destructive text-xs">
                          <AlertCircle className="h-3 w-3" />
                          {seatError}
                        </div>
                      )}
                      {seatAvailability && !seatError && (
                        <p className="text-xs text-muted-foreground">
                          {seatAvailability.available} of {seatAvailability.total} seats available
                        </p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Shift conflict info box */}
              {selectedShift && (
                <div className="flex items-start gap-2 rounded-md border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 p-3">
                  <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-blue-800 dark:text-blue-300">
                    <strong>Seat Sharing Rules:</strong> Morning and Noon shift students can share the same seat.
                    &quot;Both&quot; shift students have exclusive seat access and cannot share with anyone.
                  </div>
                </div>
              )}
            </div>

            <Separator />

            {/* Fee Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">Fee Information</h3>

              {/* Fee summary card */}
              <Card className="border-dashed">
                <CardHeader className="pb-2 pt-4 px-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm">Fee Summary</CardTitle>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-medium ${
                        currentFeeStatus === 'Paid'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                          : currentFeeStatus === 'Partial'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800'
                      }`}
                    >
                      {currentFeeStatus}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="text-lg font-bold">{formatCurrency(typeof watchedTotalFees === 'number' ? watchedTotalFees : 0)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Paid</p>
                      <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(typeof watchedAmountPaid === 'number' ? watchedAmountPaid : 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Remaining</p>
                      <p className="text-lg font-bold text-red-600 dark:text-red-400">
                        {formatCurrency(remaining)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="totalFees"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Fees</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="0" {...field} onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : 0)} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="amountPaid"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount Paid</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="0" {...field} onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : 0)} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Quick pay buttons */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Quick:</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => handleQuickPay('unpaid')}
                >
                  Mark Unpaid (₹0)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => handleQuickPay('half')}
                >
                  Half (50%)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => handleQuickPay('full')}
                >
                  Full Paid
                </Button>
              </div>
            </div>

            <Separator />

            {/* Notes & Active Status */}
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Add any notes..." className="resize-none" rows={2} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {isEditing && (
                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel className="text-sm">Active Status</FormLabel>
                        <p className="text-xs text-muted-foreground">
                          Inactive students cannot use library facilities
                        </p>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {isEditing ? 'Updating...' : 'Creating...'}
                  </>
                ) : isEditing ? (
                  'Update Student'
                ) : (
                  'Create Student'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

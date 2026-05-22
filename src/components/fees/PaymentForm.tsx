'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { IndianRupee } from 'lucide-react'

const paymentSchema = z.object({
  studentId: z.string().min(1, 'Student is required'),
  amount: z.coerce.number().min(1, 'Amount must be at least ₹1'),
  paymentMonth: z.string().min(1, 'Payment month is required'),
  paymentMethod: z.string().min(1, 'Payment method is required'),
  remarks: z.string().optional(),
})

type PaymentFormValues = z.infer<typeof paymentSchema>

interface Student {
  id: string
  name: string
  mobile: string
  shiftId: string | null
  totalFees: number
  amountPaid: number
  remainingAmount: number
  feesStatus: string
  isActive: boolean
  shift?: {
    shiftName: string
  }
}

interface PaymentFormProps {
  open: boolean
  onClose: () => void
  studentId?: string
  onSaved: () => void
}

export function PaymentForm({ open, onClose, studentId, onSaved }: PaymentFormProps) {
  const [students, setStudents] = useState<Student[]>([])
  const [studentsLoading, setStudentsLoading] = useState(false)

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      studentId: '',
      amount: 0,
      paymentMonth: new Date().toISOString().slice(0, 7),
      paymentMethod: 'Cash',
      remarks: '',
    },
  })

  const watchStudentId = form.watch('studentId')
  const selectedStudent = students.find((s) => s.id === watchStudentId)

  // Fetch students when dialog opens
  useEffect(() => {
    if (open) {
      fetchStudents()
      // Set default payment month to current month
      form.setValue('paymentMonth', new Date().toISOString().slice(0, 7))
    }
  }, [open, form])

  // Set studentId if passed as prop
  useEffect(() => {
    if (studentId && open) {
      form.setValue('studentId', studentId)
    }
  }, [studentId, open, form])

  // Auto-suggest amount when student changes
  useEffect(() => {
    if (selectedStudent) {
      const remaining = Math.max(0, selectedStudent.remainingAmount)
      if (remaining > 0) {
        form.setValue('amount', remaining)
      }
    }
  }, [watchStudentId, selectedStudent, form])

  const fetchStudents = async () => {
    setStudentsLoading(true)
    try {
      const data = await api.get('/students?isActive=true&limit=100')
      const studentList = (data as { students: Student[] }).students || []
      setStudents(studentList)
    } catch {
      setStudents([])
    } finally {
      setStudentsLoading(false)
    }
  }

  const onSubmit = async (values: PaymentFormValues) => {
    try {
      await api.post('/payments', values)
      toast.success(`Payment of ₹${values.amount} recorded successfully`)
      onSaved()
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to record payment'
      toast.error(errorMessage)
    }
  }

  const getQuickAmounts = () => {
    if (!selectedStudent) return []
    const shiftName = selectedStudent.shift?.shiftName
    const remaining = Math.max(0, selectedStudent.remainingAmount)
    const amounts = []

    if (shiftName === 'Morning' || shiftName === 'Noon') {
      amounts.push({ label: '₹350 (Single Shift)', value: 350 })
    }
    if (shiftName === 'Both') {
      amounts.push({ label: '₹600 (Both Shift)', value: 600 })
    }
    // Always offer full due
    if (remaining > 0) {
      amounts.push({ label: `Full Due (₹${remaining})`, value: remaining })
    }
    return amounts
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            Record Payment
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Student Selector */}
            <FormField
              control={form.control}
              name="studentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Student</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={studentsLoading ? 'Loading students...' : 'Select student'} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {students.map((student) => (
                        <SelectItem key={student.id} value={student.id}>
                          <span className="flex items-center gap-2">
                            {student.name}
                            {student.shift && (
                              <Badge variant="outline" className="text-[9px] px-1 py-0">
                                {student.shift.shiftName}
                              </Badge>
                            )}
                            {student.remainingAmount > 0 && (
                              <span className="text-[10px] text-amber-600 dark:text-amber-400">
                                Due: ₹{student.remainingAmount}
                              </span>
                            )}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Student Fee Info Card */}
            {selectedStudent && (
              <Card className="bg-accent/50">
                <CardContent className="py-3 px-4">
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total</p>
                      <p className="text-sm font-bold">₹{selectedStudent.totalFees}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Paid</p>
                      <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">₹{selectedStudent.amountPaid}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Remaining</p>
                      <p className="text-sm font-bold text-amber-600 dark:text-amber-400">₹{selectedStudent.remainingAmount}</p>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-center">
                    <Badge
                      className={
                        selectedStudent.feesStatus === 'Paid'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 border-0 text-[10px]'
                          : selectedStudent.feesStatus === 'Partial'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 border-0 text-[10px]'
                            : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 border-0 text-[10px]'
                      }
                    >
                      {selectedStudent.feesStatus}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Amount */}
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount (₹)</FormLabel>
                  <FormControl>
                    <Input type="number" min={1} {...field} />
                  </FormControl>
                  <FormMessage />

                  {/* Quick Amount Buttons */}
                  {selectedStudent && getQuickAmounts().length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {getQuickAmounts().map((item) => (
                        <Button
                          key={item.label}
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-xs h-7"
                          onClick={() => form.setValue('amount', item.value)}
                        >
                          {item.label}
                        </Button>
                      ))}
                    </div>
                  )}
                </FormItem>
              )}
            />

            {/* Payment Method */}
            <FormField
              control={form.control}
              name="paymentMethod"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Method</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select method" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Cash">Cash</SelectItem>
                      <SelectItem value="UPI">UPI</SelectItem>
                      <SelectItem value="Card">Card</SelectItem>
                      <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Payment Month */}
            <FormField
              control={form.control}
              name="paymentMonth"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Month</FormLabel>
                  <FormControl>
                    <Input type="month" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Remarks */}
            <FormField
              control={form.control}
              name="remarks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Remarks (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any additional notes..."
                      className="resize-none h-16"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white border-0"
              >
                {form.formState.isSubmitting ? 'Recording...' : 'Record Payment'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

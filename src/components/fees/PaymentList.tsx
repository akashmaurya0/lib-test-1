'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { format } from 'date-fns'

interface Payment {
  id: string
  studentId: string
  amount: number
  paymentDate: string
  paymentMonth: string
  paymentMethod: string
  status: string
  receiptNumber: string | null
  remarks: string | null
  createdAt: string
  student: {
    id: string
    name: string
    mobile: string
    email: string
  }
}

interface PaymentListProps {
  onAddPayment: (studentId?: string) => void
  refreshKey: number
  filter?: string
}

const statusBadgeConfig: Record<string, string> = {
  Completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 border-0',
  Pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 border-0',
  Failed: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 border-0',
}

export function PaymentList({ onAddPayment, refreshKey, filter }: PaymentListProps) {
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('all')
  const limit = 10

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      })

      if (filter === 'pending') {
        params.set('status', 'Pending')
      }

      if (paymentMethod && paymentMethod !== 'all') {
        params.set('paymentMethod', paymentMethod)
      }

      const data = await api.get(`/payments?${params.toString()}`)
      const paymentList = (data as { payments: Payment[]; pagination: { page: number; limit: number; total: number; totalPages: number } }).payments || []
      const pagination = (data as { payments: Payment[]; pagination: { page: number; limit: number; total: number; totalPages: number } }).pagination

      // Client-side search filter if search is provided
      let filtered = paymentList
      if (search) {
        const q = search.toLowerCase()
        filtered = paymentList.filter(
          (p) =>
            p.student?.name?.toLowerCase().includes(q) ||
            p.receiptNumber?.toLowerCase().includes(q)
        )
      }

      setPayments(filtered)
      setTotalPages(pagination?.totalPages || 1)
      setTotal(pagination?.total || 0)
    } catch {
      setPayments([])
    } finally {
      setLoading(false)
    }
  }, [page, filter, paymentMethod, search])

  useEffect(() => {
    fetchPayments()
  }, [refreshKey, fetchPayments])

  useEffect(() => {
    // Reset to page 1 when filters change
    setPage(1)
  }, [search, paymentMethod])

  // Re-fetch when search/method changes (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPayments()
    }, 300)
    return () => clearTimeout(timer)
  }, [search, paymentMethod, fetchPayments])

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`

  const formatDate = (dateStr: string) => {
    try {
      return format(new Date(dateStr), 'dd MMM yyyy')
    } catch {
      return dateStr
    }
  }

  if (loading && payments.length === 0) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-12 bg-muted animate-pulse rounded" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by student name or receipt #..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-9"
          />
        </div>
        <Select value={paymentMethod} onValueChange={setPaymentMethod}>
          <SelectTrigger className="w-full sm:w-[180px] h-9">
            <SelectValue placeholder="Payment Method" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Methods</SelectItem>
            <SelectItem value="Cash">Cash</SelectItem>
            <SelectItem value="UPI">UPI</SelectItem>
            <SelectItem value="Card">Card</SelectItem>
            <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student Name</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Month</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Receipt #</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No payments found
                </TableCell>
              </TableRow>
            ) : (
              payments.map((payment) => (
                <TableRow key={payment.id} className="hover:bg-accent/50">
                  <TableCell className="font-medium">{payment.student?.name || 'Unknown'}</TableCell>
                  <TableCell>{formatCurrency(payment.amount)}</TableCell>
                  <TableCell>{payment.paymentMonth || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px]">
                      {payment.paymentMethod}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={statusBadgeConfig[payment.status] || 'bg-gray-100 text-gray-700 border-0'}>
                      {payment.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {formatDate(payment.paymentDate)}
                  </TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {payment.receiptNumber || '—'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Showing {((page - 1) * limit) + 1}–{Math.min(page * limit, total)} of {total} payments
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

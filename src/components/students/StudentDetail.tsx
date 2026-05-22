'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { Phone, Mail, MapPin, CreditCard, Calendar, Armchair, Clock, QrCode, Pencil, Trash2, Check, X, FileText, User } from 'lucide-react'

const SHIFT_FEES: Record<string, number> = { Morning: 350, Noon: 350, Both: 600 }

interface Shift {
  id: string
  shiftName: string
  startTime: string
  endTime: string
  totalSeats: number
  availableSeats: number
  isActive: boolean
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

interface StudentDetailProps {
  open: boolean
  onClose: () => void
  student: Student | null
  onEdit: (student: Student) => void
  onDelete: (student: Student) => void
}

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

function getFeeStatusBadgeColor(status: string): string {
  switch (status) {
    case 'Paid': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
    case 'Unpaid': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800'
    case 'Partial': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800'
    default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
  }
}

function getShiftBadgeColor(shiftName: string): string {
  switch (shiftName) {
    case 'Morning': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800'
    case 'Noon': return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800'
    case 'Both': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
    default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
  }
}

function getFeeStatusFromAmounts(paid: number, total: number): string {
  if (total <= 0) return 'Unpaid'
  if (paid >= total) return 'Paid'
  if (paid > 0) return 'Partial'
  return 'Unpaid'
}

export function StudentDetail({ open, onClose, student, onEdit, onDelete }: StudentDetailProps) {
  const [editingFee, setEditingFee] = useState(false)
  const [editAmount, setEditAmount] = useState('')
  const [saving, setSaving] = useState(false)

  if (!student) return null

  const remaining = Math.max(0, student.totalFees - student.amountPaid)
  const previewStatus = editingFee
    ? getFeeStatusFromAmounts(parseFloat(editAmount) || 0, student.totalFees)
    : student.feesStatus
  const previewRemaining = editingFee
    ? Math.max(0, student.totalFees - (parseFloat(editAmount) || 0))
    : remaining

  const startEditingFee = () => {
    setEditAmount(String(student.amountPaid))
    setEditingFee(true)
  }

  const cancelEditingFee = () => {
    setEditingFee(false)
    setEditAmount('')
  }

  const saveFeeEdit = async () => {
    const newAmount = parseFloat(editAmount) || 0
    setSaving(true)
    try {
      await api.put(`/students/${student.id}`, { amountPaid: newAmount })
      toast.success('Fee updated successfully')
      setEditingFee(false)
      // Trigger a re-fetch by closing and re-opening (parent should handle refresh)
      onClose()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update fee'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const handleQuickPay = async (type: 'unpaid' | 'half' | 'full') => {
    const newAmount =
      type === 'unpaid' ? 0
      : type === 'half' ? Math.round(student.totalFees / 2)
      : student.totalFees

    setSaving(true)
    try {
      await api.put(`/students/${student.id}`, { amountPaid: newAmount })
      toast.success(`Fee updated to ${formatCurrency(newAmount)}`)
      setEditingFee(false)
      onClose()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update fee'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const initial = student.name.charAt(0).toUpperCase()

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Student Details</DialogTitle>
        </DialogHeader>

        {/* Profile Header */}
        <div className="flex items-center gap-4 pb-2">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 shrink-0 shadow-lg shadow-emerald-500/20">
            <span className="text-2xl font-bold text-white">{initial}</span>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold truncate">{student.name}</h2>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              {student.shift && (
                <Badge variant="outline" className={`text-[10px] font-medium ${getShiftBadgeColor(student.shift.shiftName)}`}>
                  {student.shift.shiftName}
                </Badge>
              )}
              <Badge
                variant="outline"
                className={`text-[10px] font-medium ${
                  student.isActive
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                    : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800'
                }`}
              >
                {student.isActive ? 'Active' : 'Expired'}
              </Badge>
            </div>
          </div>
        </div>

        <Separator />

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-3">
          <InfoItem
            icon={<Phone className="h-3.5 w-3.5" />}
            label="Mobile"
            value={student.mobile}
          />
          <InfoItem
            icon={<Mail className="h-3.5 w-3.5" />}
            label="Email"
            value={student.email || '—'}
          />
          <InfoItem
            icon={<MapPin className="h-3.5 w-3.5" />}
            label="Address"
            value={student.address || '—'}
          />
          <InfoItem
            icon={<CreditCard className="h-3.5 w-3.5" />}
            label="Aadhaar"
            value={student.aadhaarNumber || '—'}
          />
          <InfoItem
            icon={<Calendar className="h-3.5 w-3.5" />}
            label="Joined"
            value={student.joiningDate ? format(new Date(student.joiningDate), 'dd MMM yyyy') : '—'}
          />
          <InfoItem
            icon={<Calendar className="h-3.5 w-3.5" />}
            label="Expiry"
            value={student.expiryDate ? format(new Date(student.expiryDate), 'dd MMM yyyy') : '—'}
          />
          <InfoItem
            icon={<Clock className="h-3.5 w-3.5" />}
            label="Shift"
            value={student.shift ? `${student.shift.shiftName} (${student.shift.startTime}-${student.shift.endTime})` : '—'}
          />
          <InfoItem
            icon={<Armchair className="h-3.5 w-3.5" />}
            label="Seat"
            value={student.seatNumber ? `Seat #${student.seatNumber}` : '—'}
          />
        </div>

        <Separator />

        {/* Fee Info Card */}
        <Card>
          <CardHeader className="pb-2 pt-4 px-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">Fee Information</CardTitle>
              {!editingFee ? (
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={startEditingFee}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-emerald-600"
                    onClick={saveFeeEdit}
                    disabled={saving}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={cancelEditingFee}>
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-3">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="text-lg font-bold">{formatCurrency(student.totalFees)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Paid</p>
                {editingFee ? (
                  <Input
                    type="number"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="h-8 text-center text-lg font-bold text-emerald-600 dark:text-emerald-400 p-1"
                    min={0}
                    max={student.totalFees}
                  />
                ) : (
                  <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(student.amountPaid)}
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Remaining</p>
                <p className="text-lg font-bold text-red-600 dark:text-red-400">
                  {formatCurrency(previewRemaining)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <Badge
                variant="outline"
                className={`text-xs font-medium ${getFeeStatusBadgeColor(previewStatus)}`}
              >
                {previewStatus}
                {editingFee && previewStatus !== student.feesStatus && (
                  <span className="ml-1 text-[10px] opacity-60">(preview)</span>
                )}
              </Badge>
            </div>

            {/* Quick buttons */}
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => handleQuickPay('unpaid')}
                disabled={saving}
              >
                ₹0 (Mark Unpaid)
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => handleQuickPay('half')}
                disabled={saving}
              >
                Half (50%)
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => handleQuickPay('full')}
                disabled={saving}
              >
                Full Paid
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* QR Code Placeholder */}
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-4">
          <div className="flex h-24 w-24 items-center justify-center rounded-lg bg-muted">
            <QrCode className="h-10 w-10 text-muted-foreground" />
          </div>
          <p className="text-xs text-muted-foreground">QR Code</p>
        </div>

        {/* Notes */}
        {student.notes && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              <FileText className="h-4 w-4" />
              Notes
            </div>
            <p className="text-sm text-muted-foreground bg-muted/50 rounded-md p-3">
              {student.notes}
            </p>
          </div>
        )}

        <Separator />

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => onEdit(student)}
          >
            <Pencil className="h-4 w-4 mr-2" />
            Edit
          </Button>
          <Button
            variant="outline"
            className="flex-1 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
            onClick={() => onDelete(student)}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function InfoItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <div className="mt-0.5 text-muted-foreground shrink-0">{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{label}</p>
        <p className="text-sm truncate">{value}</p>
      </div>
    </div>
  )
}

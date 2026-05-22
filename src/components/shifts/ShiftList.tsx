'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { Pencil, Trash2, Clock, Users } from 'lucide-react'

interface Shift {
  id: string
  shiftName: string
  startTime: string
  endTime: string
  totalSeats: number
  availableSeats: number
  isActive: boolean
  createdAt: string
  updatedAt: string
  _count?: { students: number }
}

interface ShiftListProps {
  onEdit: (shift: Shift) => void
  refreshKey: number
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHours = hours % 12 || 12
  return `${String(displayHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`
}

function getShiftAccent(shiftName: string) {
  switch (shiftName) {
    case 'Morning':
      return { gradient: 'from-amber-500 to-orange-500', badgeColor: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300' }
    case 'Noon':
      return { gradient: 'from-cyan-500 to-teal-500', badgeColor: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300' }
    case 'Both':
      return { gradient: 'from-emerald-500 to-teal-500', badgeColor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300' }
    default:
      return { gradient: 'from-gray-400 to-gray-500', badgeColor: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' }
  }
}

function getShiftFee(shiftName: string): number {
  switch (shiftName) {
    case 'Morning': return 350
    case 'Noon': return 350
    case 'Both': return 600
    default: return 0
  }
}

export function ShiftList({ onEdit, refreshKey }: ShiftListProps) {
  const [shifts, setShifts] = useState<Shift[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchShifts()
  }, [refreshKey])

  const fetchShifts = async () => {
    setLoading(true)
    try {
      const data = await api.get('/shifts')
      setShifts(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Failed to load shifts')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (shiftId: string, shiftName: string) => {
    try {
      await api.delete(`/shifts/${shiftId}`)
      toast.success(`Shift "${shiftName}" deleted successfully`)
      fetchShifts()
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete shift'
      toast.error(errorMessage)
    }
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <div className="h-1 bg-muted rounded-t-lg" />
            <CardContent className="pt-5 space-y-3">
              <div className="h-5 bg-muted rounded w-2/3" />
              <div className="h-4 bg-muted rounded w-1/2" />
              <div className="h-3 bg-muted rounded w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (shifts.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-12 text-center">
          <Clock className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
          <p className="text-muted-foreground text-sm">No shifts found. Create your first shift to get started.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {shifts.map((shift, index) => {
        const accent = getShiftAccent(shift.shiftName)
        const fee = getShiftFee(shift.shiftName)
        const occupiedSeats = shift.totalSeats - shift.availableSeats
        const occupancyPercent = shift.totalSeats > 0 ? Math.round((occupiedSeats / shift.totalSeats) * 100) : 0
        const studentCount = shift._count?.students ?? occupiedSeats

        return (
          <motion.div
            key={shift.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.3 }}
          >
            <Card className="relative overflow-hidden hover:shadow-lg transition-shadow">
              {/* Top accent bar */}
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${accent.gradient}`} />

              <CardContent className="pt-5 pb-4 px-5">
                {/* Header: Name + Active Badge */}
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-base">{shift.shiftName}</h3>
                    <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>{formatTime(shift.startTime)} – {formatTime(shift.endTime)}</span>
                    </div>
                  </div>
                  <Badge
                    variant="secondary"
                    className={
                      shift.isActive
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 border-0 text-[10px]'
                        : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 border-0 text-[10px]'
                    }
                  >
                    {shift.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>

                {/* Fee Badge */}
                <Badge className={`${accent.badgeColor} border-0 text-xs mb-3`}>
                  ₹{fee}/month
                </Badge>

                {/* Occupancy Progress */}
                <div className="space-y-1.5 mb-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Occupancy</span>
                    <span>{occupancyPercent}%</span>
                  </div>
                  <Progress value={occupancyPercent} className="h-2" />
                </div>

                {/* Student count */}
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4">
                  <Users className="h-3 w-3" />
                  <span>{studentCount} student{studentCount !== 1 ? 's' : ''} enrolled</span>
                  <span className="text-muted-foreground/50">•</span>
                  <span>{shift.availableSeats} seat{shift.availableSeats !== 1 ? 's' : ''} available</span>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-xs"
                    onClick={() => onEdit(shift)}
                  >
                    <Pencil className="h-3 w-3 mr-1.5" />
                    Edit
                  </Button>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-8 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-950/30 border-red-200 dark:border-red-800"
                      >
                        <Trash2 className="h-3 w-3 mr-1.5" />
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Shift</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete the <strong>{shift.shiftName}</strong> shift?
                          This action cannot be undone. Shifts with active students cannot be deleted.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(shift.id, shift.shiftName)}
                          className="bg-red-600 hover:bg-red-700 text-white"
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )
      })}
    </div>
  )
}

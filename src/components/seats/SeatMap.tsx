'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ScrollArea } from '@/components/ui/scroll-area'
import { api } from '@/lib/api'
import { Armchair, Users, Info, CheckCircle, XCircle, AlertTriangle } from 'lucide-react'

interface ShiftInfo {
  id: string
  shiftName: string
  startTime: string
  endTime: string
  totalSeats: number
  availableSeats: number
  isActive: boolean
}

interface OccupiedBy {
  id: string
  name: string
  shiftName: string
}

interface SeatData {
  number: number
  status: 'available' | 'occupied'
  occupiedBy: OccupiedBy[]
  occupiedShifts: string[]
}

interface SeatApiResponse {
  seats: SeatData[]
  shift: ShiftInfo
  stats: { total: number; available: number; occupied: number }
}

function shiftsConflict(shiftA: string, shiftB: string): boolean {
  if (shiftA === 'Both' || shiftB === 'Both') return true
  if (shiftA === shiftB) return true
  return false
}

function getSeatStatus(seat: SeatData, currentShiftName: string): 'available' | 'occupied' | 'shared' {
  if (seat.occupiedBy.length === 0) return 'available'

  // Check if any student on this seat conflicts with current shift
  const hasConflict = seat.occupiedBy.some((s) =>
    shiftsConflict(currentShiftName, s.shiftName)
  )

  if (hasConflict) return 'occupied'

  // Has students but no conflict with current shift = shared (available)
  return 'shared'
}

const statusConfig = {
  available: {
    bg: 'bg-emerald-500 hover:bg-emerald-600',
    label: 'Available',
    icon: CheckCircle,
    textColor: 'text-emerald-600 dark:text-emerald-400',
  },
  occupied: {
    bg: 'bg-red-500 hover:bg-red-600',
    label: 'Occupied',
    icon: XCircle,
    textColor: 'text-red-600 dark:text-red-400',
  },
  shared: {
    bg: 'bg-amber-500 hover:bg-amber-600',
    label: 'Shared',
    icon: AlertTriangle,
    textColor: 'text-amber-600 dark:text-amber-400',
  },
}

export function SeatMap() {
  const [shifts, setShifts] = useState<ShiftInfo[]>([])
  const [selectedShiftId, setSelectedShiftId] = useState<string>('')
  const [seatData, setSeatData] = useState<SeatApiResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedSeat, setSelectedSeat] = useState<SeatData | null>(null)
  const [seatDialogOpen, setSeatDialogOpen] = useState(false)

  // Fetch shifts
  useEffect(() => {
    const fetchShifts = async () => {
      try {
        const data = await api.get('/shifts')
        const shiftList = Array.isArray(data) ? data : []
        const activeShifts = shiftList.filter((s: ShiftInfo) => s.isActive)
        setShifts(activeShifts)
        if (activeShifts.length > 0 && !selectedShiftId) {
          setSelectedShiftId(activeShifts[0].id)
        }
      } catch {
        // silently fail
      }
    }
    fetchShifts()
  }, [])

  // Fetch seats when shift changes
  useEffect(() => {
    if (!selectedShiftId) return
    const fetchSeats = async () => {
      setLoading(true)
      try {
        const data = await api.get(`/seats?shiftId=${selectedShiftId}`)
        setSeatData(data as SeatApiResponse)
      } catch {
        setSeatData(null)
      } finally {
        setLoading(false)
      }
    }
    fetchSeats()
  }, [selectedShiftId])

  const currentShift = shifts.find((s) => s.id === selectedShiftId)
  const currentShiftName = currentShift?.shiftName || ''

  // Compute stats
  const computeStats = () => {
    if (!seatData) return { available: 0, occupied: 0, shared: 0, total: 0 }
    let available = 0
    let occupied = 0
    let shared = 0
    seatData.seats.forEach((seat) => {
      const status = getSeatStatus(seat, currentShiftName)
      if (status === 'available') available++
      else if (status === 'occupied') occupied++
      else if (status === 'shared') shared++
    })
    return { available, occupied, shared, total: seatData.stats.total }
  }

  const stats = computeStats()

  const handleSeatClick = (seat: SeatData) => {
    setSelectedSeat(seat)
    setSeatDialogOpen(true)
  }

  if (shifts.length === 0 && !loading) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-12 text-center">
          <Armchair className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
          <p className="text-muted-foreground text-sm">No active shifts found. Create shifts first to view the seat map.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Shift Tabs */}
      <Tabs
        value={selectedShiftId}
        onValueChange={setSelectedShiftId}
      >
        <TabsList className="grid w-full grid-cols-{shifts.length}" style={{ gridTemplateColumns: `repeat(${shifts.length}, 1fr)` }}>
          {shifts.map((shift) => (
            <TabsTrigger key={shift.id} value={shift.id}>
              {shift.shiftName}
            </TabsTrigger>
          ))}
        </TabsList>

        {shifts.map((shift) => (
          <TabsContent key={shift.id} value={shift.id} className="space-y-6 mt-4">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card className="border-0 bg-emerald-50 dark:bg-emerald-950/30">
                <CardContent className="py-3 px-4 flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" />
                  <div>
                    <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400">{stats.available}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Available</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-0 bg-red-50 dark:bg-red-950/30">
                <CardContent className="py-3 px-4 flex items-center gap-3">
                  <XCircle className="h-5 w-5 text-red-500 shrink-0" />
                  <div>
                    <p className="text-xl font-bold text-red-700 dark:text-red-400">{stats.occupied}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Occupied</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-0 bg-amber-50 dark:bg-amber-950/30">
                <CardContent className="py-3 px-4 flex items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
                  <div>
                    <p className="text-xl font-bold text-amber-700 dark:text-amber-400">{stats.shared}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Shared</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-0 bg-gray-50 dark:bg-gray-950/30">
                <CardContent className="py-3 px-4 flex items-center gap-3">
                  <Armchair className="h-5 w-5 text-gray-500 shrink-0" />
                  <div>
                    <p className="text-xl font-bold">{stats.total}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Seat Sharing Rules Info */}
            <Card className="border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20">
              <CardContent className="py-3 px-4">
                <div className="flex items-start gap-3">
                  <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p className="font-medium text-blue-700 dark:text-blue-300">Seat Sharing Rules</p>
                    <p><strong>Morning + Noon</strong> students can share the same seat (different time slots).</p>
                    <p><strong>Both</strong> shift students occupy the seat for the entire day and cannot share.</p>
                    <p>
                      <span className="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-500 align-middle mr-1" />
                      Available &nbsp;
                      <span className="inline-block w-2.5 h-2.5 rounded-sm bg-red-500 align-middle mr-1" />
                      Occupied &nbsp;
                      <span className="inline-block w-2.5 h-2.5 rounded-sm bg-amber-500 align-middle mr-1" />
                      Shared (available but occupied by non-conflicting shift)
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Seat Grid */}
            {loading ? (
              <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-10 gap-2">
                {Array.from({ length: 50 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-square rounded-lg bg-muted animate-pulse"
                  />
                ))}
              </div>
            ) : seatData ? (
              <TooltipProvider delayDuration={200}>
                <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-10 gap-2">
                  {seatData.seats.map((seat, index) => {
                    const status = getSeatStatus(seat, currentShiftName)
                    const config = statusConfig[status]
                    const tooltipText =
                      status === 'available'
                        ? `Seat ${seat.number} — Available`
                        : status === 'shared'
                          ? `Seat ${seat.number} — Shared (${seat.occupiedBy.map((s) => `${s.name} (${s.shiftName})`).join(', ')})`
                          : `Seat ${seat.number} — Occupied by ${seat.occupiedBy.map((s) => s.name).join(', ')}`

                    return (
                      <motion.div
                        key={seat.number}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.01, duration: 0.2 }}
                      >
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              className={`w-full aspect-square rounded-lg text-white text-xs font-bold ${config.bg} transition-all shadow-sm`}
                              onClick={() => handleSeatClick(seat)}
                            >
                              {seat.number}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-[200px]">
                            <p className="text-xs">{tooltipText}</p>
                          </TooltipContent>
                        </Tooltip>
                      </motion.div>
                    )
                  })}
                </div>
              </TooltipProvider>
            ) : (
              <Card className="border-dashed">
                <CardContent className="py-8 text-center">
                  <p className="text-muted-foreground text-sm">Failed to load seat data</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Seat Detail Dialog */}
      <Dialog open={seatDialogOpen} onOpenChange={setSeatDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Armchair className="h-5 w-5" />
              Seat {selectedSeat?.number}
            </DialogTitle>
          </DialogHeader>
          {selectedSeat && (() => {
            const status = getSeatStatus(selectedSeat, currentShiftName)
            const config = statusConfig[status]
            const StatusIcon = config.icon
            return (
              <div className="space-y-4">
                {/* Status */}
                <div className="flex items-center gap-2">
                  <StatusIcon className={`h-5 w-5 ${config.textColor}`} />
                  <Badge
                    className={`${status === 'available' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300' : status === 'occupied' ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'} border-0`}
                  >
                    {config.label}
                  </Badge>
                </div>

                {/* Students on this seat */}
                {selectedSeat.occupiedBy.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium">Students on this seat:</h4>
                    <ScrollArea className="max-h-40">
                      <div className="space-y-2">
                        {selectedSeat.occupiedBy.map((student) => (
                          <div
                            key={student.id}
                            className="flex items-center justify-between rounded-lg border p-2"
                          >
                            <div className="flex items-center gap-2">
                              <Users className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="text-sm font-medium">{student.name}</span>
                            </div>
                            <Badge variant="outline" className="text-[10px]">
                              {student.shiftName}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}

                {/* Conflict explanation */}
                {status === 'occupied' && currentShiftName && (
                  <Card className="bg-red-50/50 dark:bg-red-950/20 border-red-200/50 dark:border-red-800/30">
                    <CardContent className="py-2 px-3">
                      <p className="text-xs text-red-700 dark:text-red-400">
                        This seat is occupied by a student in a conflicting shift.
                        {currentShiftName === 'Both'
                          ? ' "Both" shift students cannot share seats.'
                          : ` A ${currentShiftName} shift student cannot share with students in the same or "Both" shift.`}
                      </p>
                    </CardContent>
                  </Card>
                )}

                {status === 'shared' && (
                  <Card className="bg-amber-50/50 dark:bg-amber-950/20 border-amber-200/50 dark:border-amber-800/30">
                    <CardContent className="py-2 px-3">
                      <p className="text-xs text-amber-700 dark:text-amber-400">
                        This seat is available for the {currentShiftName} shift because the current occupant is in a non-conflicting time slot.
                        Morning and Noon students can share the same physical seat.
                      </p>
                    </CardContent>
                  </Card>
                )}

                {status === 'available' && (
                  <Card className="bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/50 dark:border-emerald-800/30">
                    <CardContent className="py-2 px-3">
                      <p className="text-xs text-emerald-700 dark:text-emerald-400">
                        This seat is completely available. No students are assigned to it in any shift.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )
          })()}
        </DialogContent>
      </Dialog>
    </div>
  )
}

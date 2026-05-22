'use client'

import { useState } from 'react'
import { ShiftList } from './ShiftList'
import { ShiftForm } from './ShiftForm'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Plus, Clock, Tag } from 'lucide-react'

const pricingCards = [
  {
    label: 'Morning',
    time: '06:00 AM – 12:00 PM',
    fee: 350,
    gradient: 'from-amber-500 to-orange-500',
    bgLight: 'bg-amber-50 dark:bg-amber-950/30',
    textColor: 'text-amber-700 dark:text-amber-400',
  },
  {
    label: 'Noon',
    time: '12:00 PM – 06:00 PM',
    fee: 350,
    gradient: 'from-cyan-500 to-teal-500',
    bgLight: 'bg-cyan-50 dark:bg-cyan-950/30',
    textColor: 'text-cyan-700 dark:text-cyan-400',
  },
  {
    label: 'Both',
    time: '06:00 AM – 06:00 PM',
    fee: 600,
    save: 100,
    gradient: 'from-emerald-500 to-teal-500',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/30',
    textColor: 'text-emerald-700 dark:text-emerald-400',
  },
]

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

export function ShiftsPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editingShift, setEditingShift] = useState<Shift | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const handleAddShift = () => {
    setEditingShift(null)
    setFormOpen(true)
  }

  const handleEditShift = (shift: Shift) => {
    setEditingShift(shift)
    setFormOpen(true)
  }

  const handleFormClose = () => {
    setFormOpen(false)
    setEditingShift(null)
  }

  const handleSaved = () => {
    setRefreshKey((k) => k + 1)
    setFormOpen(false)
    setEditingShift(null)
  }

  return (
    <div className="space-y-6">
      {/* Pricing Overview */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Tag className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-lg font-semibold">Pricing Overview</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {pricingCards.map((card) => (
            <Card key={card.label} className={`relative overflow-hidden ${card.bgLight} border-0`}>
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.gradient}`} />
              <CardContent className="pt-5 pb-4 px-5">
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-semibold ${card.textColor}`}>{card.label}</span>
                  {card.save && (
                    <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 border-0 text-[10px] px-2">
                      Save ₹{card.save}
                    </Badge>
                  )}
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold">₹{card.fee}</span>
                  <span className="text-xs text-muted-foreground">/month</span>
                </div>
                <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{card.time}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Shift List + Add Button */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Manage Shifts</h2>
        <Button onClick={handleAddShift} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white border-0 shadow-md">
          <Plus className="h-4 w-4 mr-2" />
          Add Shift
        </Button>
      </div>

      <ShiftList onEdit={handleEditShift} refreshKey={refreshKey} />

      <ShiftForm
        open={formOpen}
        onClose={handleFormClose}
        shift={editingShift}
        onSaved={handleSaved}
      />
    </div>
  )
}

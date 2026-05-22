'use client'

import { useState } from 'react'
import { PaymentList } from './PaymentList'
import { PaymentForm } from './PaymentForm'
import { FeeReport } from './FeeReport'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Plus, IndianRupee, Tag, Clock } from 'lucide-react'

const pricingCards = [
  {
    label: 'Morning',
    fee: 350,
    gradient: 'from-amber-500 to-orange-500',
    bgLight: 'bg-amber-50 dark:bg-amber-950/30',
    textColor: 'text-amber-700 dark:text-amber-400',
  },
  {
    label: 'Noon',
    fee: 350,
    gradient: 'from-cyan-500 to-teal-500',
    bgLight: 'bg-cyan-50 dark:bg-cyan-950/30',
    textColor: 'text-cyan-700 dark:text-cyan-400',
  },
  {
    label: 'Both',
    fee: 600,
    save: 100,
    gradient: 'from-emerald-500 to-teal-500',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/30',
    textColor: 'text-emerald-700 dark:text-emerald-400',
  },
]

export function FeesPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [selectedStudentId, setSelectedStudentId] = useState<string | undefined>(undefined)
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeTab, setActiveTab] = useState('all')

  const handleAddPayment = (studentId?: string) => {
    setSelectedStudentId(studentId)
    setFormOpen(true)
  }

  const handleFormClose = () => {
    setFormOpen(false)
    setSelectedStudentId(undefined)
  }

  const handleSaved = () => {
    setRefreshKey((k) => k + 1)
    setFormOpen(false)
    setSelectedStudentId(undefined)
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
                  <IndianRupee className="h-4 w-4 text-muted-foreground" />
                  <span className="text-2xl font-bold">{card.fee}</span>
                  <span className="text-xs text-muted-foreground">/month</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between mb-2">
          <TabsList>
            <TabsTrigger value="all">All Payments</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
          </TabsList>
          <Button
            onClick={() => handleAddPayment()}
            className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white border-0 shadow-md"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Payment
          </Button>
        </div>

        <TabsContent value="all">
          <PaymentList
            onAddPayment={handleAddPayment}
            refreshKey={refreshKey}
          />
        </TabsContent>

        <TabsContent value="pending">
          <PaymentList
            onAddPayment={handleAddPayment}
            refreshKey={refreshKey}
            filter="pending"
          />
        </TabsContent>

        <TabsContent value="reports">
          <FeeReport refreshKey={refreshKey} />
        </TabsContent>
      </Tabs>

      <PaymentForm
        open={formOpen}
        onClose={handleFormClose}
        studentId={selectedStudentId}
        onSaved={handleSaved}
      />
    </div>
  )
}

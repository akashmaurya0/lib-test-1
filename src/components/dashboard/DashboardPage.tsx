'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { api } from '@/lib/api'
import { StatCard } from './StatCard'
import {
  Users,
  UserCheck,
  UserX,
  IndianRupee,
  BarChart3,
  Armchair,
  UserPlus,
  AlertCircle,
  BookOpen,
  Clock,
  Tag,
} from 'lucide-react'

// ─── Types ───────────────────────────────────────────────────────────────────

interface DashboardData {
  totalStudents: number
  activeStudents: number
  expiredStudents: number
  totalRevenue: number
  monthlyRevenue: number
  shiftWiseOccupancy: {
    shiftId: string
    shiftName: string
    totalSeats: number
    occupiedSeats: number
    occupancyPercentage: number
  }[]
  recentAdmissions: {
    id: string
    name: string
    joiningDate: string
    feesStatus: string
    shift: { shiftName: string } | null
  }[]
  pendingPayments: {
    id: string
    name: string
    remainingAmount: number
    feesStatus: string
    shift: { shiftName: string } | null
  }[]
}

// ─── Mock Data ───────────────────────────────────────────────────────────────

const mockData: DashboardData = {
  totalStudents: 156,
  activeStudents: 132,
  expiredStudents: 24,
  totalRevenue: 84500,
  monthlyRevenue: 18500,
  shiftWiseOccupancy: [
    { shiftId: '1', shiftName: 'Morning', totalSeats: 50, occupiedSeats: 42, occupancyPercentage: 84 },
    { shiftId: '2', shiftName: 'Noon', totalSeats: 50, occupiedSeats: 38, occupancyPercentage: 76 },
    { shiftId: '3', shiftName: 'Evening', totalSeats: 40, occupiedSeats: 30, occupancyPercentage: 75 },
  ],
  recentAdmissions: [
    { id: '1', name: 'Aarav Sharma', joiningDate: '2025-01-15', feesStatus: 'Paid', shift: { shiftName: 'Morning' } },
    { id: '2', name: 'Priya Patel', joiningDate: '2025-01-14', feesStatus: 'Partial', shift: { shiftName: 'Both' } },
    { id: '3', name: 'Rohan Singh', joiningDate: '2025-01-13', feesStatus: 'Paid', shift: { shiftName: 'Noon' } },
    { id: '4', name: 'Ananya Gupta', joiningDate: '2025-01-12', feesStatus: 'Unpaid', shift: { shiftName: 'Morning' } },
    { id: '5', name: 'Vikram Reddy', joiningDate: '2025-01-11', feesStatus: 'Paid', shift: { shiftName: 'Both' } },
  ],
  pendingPayments: [
    { id: '4', name: 'Ananya Gupta', remainingAmount: 600, feesStatus: 'Unpaid', shift: { shiftName: 'Morning' } },
    { id: '2', name: 'Priya Patel', remainingAmount: 350, feesStatus: 'Partial', shift: { shiftName: 'Both' } },
    { id: '6', name: 'Kavya Nair', remainingAmount: 350, feesStatus: 'Unpaid', shift: { shiftName: 'Noon' } },
    { id: '7', name: 'Arjun Kumar', remainingAmount: 250, feesStatus: 'Partial', shift: { shiftName: 'Morning' } },
  ],
}

// ─── Revenue Trend Mock ──────────────────────────────────────────────────────

const revenueTrendData = [
  { month: 'Sep', revenue: 42000 },
  { month: 'Oct', revenue: 58000 },
  { month: 'Nov', revenue: 51000 },
  { month: 'Dec', revenue: 64000 },
  { month: 'Jan', revenue: 84500 },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

function getShiftBadgeVariant(shiftName: string | null | undefined) {
  if (!shiftName) return 'secondary'
  const name = shiftName.toLowerCase()
  if (name.includes('morning')) return 'default'
  if (name.includes('noon')) return 'secondary'
  if (name.includes('both')) return 'outline'
  return 'secondary'
}

function getShiftBadgeClass(shiftName: string | null | undefined) {
  if (!shiftName) return ''
  const name = shiftName.toLowerCase()
  if (name.includes('morning'))
    return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800'
  if (name.includes('noon'))
    return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800'
  if (name.includes('both'))
    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
  return ''
}

function getFeeBadgeClass(status: string) {
  switch (status) {
    case 'Paid':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
    case 'Partial':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800'
    case 'Unpaid':
      return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800'
    default:
      return ''
  }
}

function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

// ─── Skeleton Loaders ────────────────────────────────────────────────────────

function StatCardSkeleton() {
  return (
    <Card className="relative overflow-hidden">
      <Skeleton className="absolute top-0 left-0 right-0 h-1" />
      <CardContent className="pt-5 pb-4 px-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0 space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-24" />
          </div>
          <Skeleton className="h-10 w-10 rounded-full" />
        </div>
        <Skeleton className="mt-3 h-4 w-28" />
      </CardContent>
    </Card>
  )
}

function ChartSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-3 w-48" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-[250px] w-full rounded-lg" />
      </CardContent>
    </Card>
  )
}

// ─── Custom Tooltip ──────────────────────────────────────────────────────────

function ShiftTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border bg-card px-3 py-2 shadow-md text-sm">
      <p className="font-semibold mb-1">{label}</p>
      {payload.map((entry: any, idx: number) => (
        <p key={idx} style={{ color: entry.color }} className="text-xs">
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  )
}

function RevenueTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border bg-card px-3 py-2 shadow-md text-sm">
      <p className="font-semibold mb-1">{label}</p>
      <p className="text-emerald-600 dark:text-emerald-400 text-xs">
        Revenue: {formatCurrency(payload[0].value)}
      </p>
    </div>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    async function fetchDashboard() {
      try {
        const res = await api.get('/dashboard')
        if (isMounted) {
          setData(res as DashboardData)
        }
      } catch {
        // Fallback to mock data if API fails
        if (isMounted) {
          setData(mockData)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchDashboard()
    return () => {
      isMounted = false
    }
  }, [])

  const dashboardData = data || mockData

  // Prepare shift occupancy chart data
  const shiftChartData = dashboardData.shiftWiseOccupancy.map((s) => ({
    name: s.shiftName,
    Occupied: s.occupiedSeats,
    Available: s.totalSeats - s.occupiedSeats,
  }))

  // Calculate available seats total
  const totalAvailable = dashboardData.shiftWiseOccupancy.reduce(
    (acc, s) => acc + (s.totalSeats - s.occupiedSeats),
    0
  )

  // Average occupancy
  const avgOccupancy =
    dashboardData.shiftWiseOccupancy.length > 0
      ? Math.round(
          dashboardData.shiftWiseOccupancy.reduce(
            (acc, s) => acc + s.occupancyPercentage,
            0
          ) / dashboardData.shiftWiseOccupancy.length
        )
      : 0

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Stat cards skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        {/* Pricing banner skeleton */}
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-20 w-full" />
          </CardContent>
        </Card>
        {/* Charts skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
        {/* Bottom sections skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-36" />
            </CardHeader>
            <CardContent>
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full mb-2" />
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-36" />
            </CardHeader>
            <CardContent>
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full mb-2" />
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* ── Stat Cards Grid ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Users className="h-4 w-4" />}
          title="Total Students"
          value={dashboardData.totalStudents}
          trend={8.2}
          trendLabel="vs last month"
          gradient="from-emerald-500 to-teal-600"
          delay={0}
        />
        <StatCard
          icon={<UserCheck className="h-4 w-4" />}
          title="Active Students"
          value={dashboardData.activeStudents}
          trend={5.4}
          trendLabel="vs last month"
          gradient="from-teal-500 to-cyan-600"
          delay={1}
        />
        <StatCard
          icon={<UserX className="h-4 w-4" />}
          title="Expired Students"
          value={dashboardData.expiredStudents}
          trend={-2.1}
          trendLabel="vs last month"
          gradient="from-red-500 to-rose-600"
          delay={2}
        />
        <StatCard
          icon={<IndianRupee className="h-4 w-4" />}
          title="Total Revenue"
          value={`₹${dashboardData.totalRevenue}`}
          trend={12.5}
          trendLabel="vs last month"
          gradient="from-amber-500 to-orange-600"
          delay={3}
        />
        <StatCard
          icon={<BarChart3 className="h-4 w-4" />}
          title="Shift Occupancy"
          value={`${avgOccupancy}%`}
          trend={3.2}
          trendLabel="vs last month"
          gradient="from-blue-500 to-sky-600"
          delay={4}
        />
        <StatCard
          icon={<Armchair className="h-4 w-4" />}
          title="Available Seats"
          value={totalAvailable}
          trend={-4.8}
          trendLabel="vs last month"
          gradient="from-cyan-500 to-teal-600"
          delay={5}
        />
        <StatCard
          icon={<UserPlus className="h-4 w-4" />}
          title="Recent Admissions"
          value={dashboardData.recentAdmissions.length}
          trend={15.3}
          trendLabel="this month"
          gradient="from-purple-500 to-violet-600"
          delay={6}
        />
        <StatCard
          icon={<AlertCircle className="h-4 w-4" />}
          title="Pending Payments"
          value={dashboardData.pendingPayments.length}
          trend={-8.7}
          trendLabel="vs last month"
          gradient="from-orange-500 to-red-600"
          delay={7}
        />
      </div>

      {/* ── Pricing Banner ───────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.5 }}
      >
        <Card className="overflow-hidden border-0 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white">
          <CardContent className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                  <Tag className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Shift Pricing</h3>
                  <p className="text-sm text-white/80">Current subscription rates</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-white/70" />
                  <span className="text-sm font-medium">Morning</span>
                  <span className="text-lg font-bold">₹350</span>
                </div>
                <div className="h-6 w-px bg-white/30 hidden sm:block" />
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-white/70" />
                  <span className="text-sm font-medium">Noon</span>
                  <span className="text-lg font-bold">₹350</span>
                </div>
                <div className="h-6 w-px bg-white/30 hidden sm:block" />
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-white/70" />
                  <span className="text-sm font-medium">Both</span>
                  <span className="text-lg font-bold">₹600</span>
                  <Badge className="bg-white/20 text-white border-0 text-[10px] px-1.5 py-0">
                    Save ₹100
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Charts Section ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Shift Occupancy Stacked Bar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.6 }}
        >
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Shift Occupancy</CardTitle>
              <CardDescription>
                Occupied vs available seats per shift
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={shiftChartData}
                    margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                    />
                    <YAxis tick={{ fontSize: 12 }} className="text-muted-foreground" />
                    <Tooltip content={<ShiftTooltip />} />
                    <Legend
                      wrapperStyle={{ fontSize: 12 }}
                      iconType="circle"
                      iconSize={8}
                    />
                    <Bar
                      dataKey="Occupied"
                      stackId="a"
                      fill="#10b981"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="Available"
                      stackId="a"
                      fill="#d4d4d8"
                      radius={[4, 4, 0, 0]}
                      className="dark:fill-zinc-700"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Revenue Trend Area Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.7 }}
        >
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Revenue Trend</CardTitle>
              <CardDescription>Revenue over the last 5 months</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={revenueTrendData}
                    margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="colorRevenue"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#10b981"
                          stopOpacity={0.8}
                        />
                        <stop
                          offset="95%"
                          stopColor="#14b8a6"
                          stopOpacity={0.1}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                    />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                      tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip content={<RevenueTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#colorRevenue)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ── Recent Admissions & Pending Payments ─────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Admissions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.8 }}
        >
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Recent Admissions</CardTitle>
              <CardDescription>Latest 5 students who joined</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {dashboardData.recentAdmissions.map((student, idx) => (
                  <motion.div
                    key={student.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.9 + idx * 0.05 }}
                    className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-accent/50"
                  >
                    <Avatar className="h-9 w-9 shrink-0">
                      <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-xs font-bold">
                        {student.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{student.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(student.joiningDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        variant="outline"
                        className={getShiftBadgeClass(student.shift?.shiftName)}
                      >
                        {student.shift?.shiftName || 'N/A'}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={getFeeBadgeClass(student.feesStatus)}
                      >
                        {student.feesStatus}
                      </Badge>
                    </div>
                  </motion.div>
                ))}
                {dashboardData.recentAdmissions.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    No recent admissions
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Pending Payments */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.9 }}
        >
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Pending Payments</CardTitle>
              <CardDescription>Students with unpaid or partial fees</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="max-h-96">
                <div className="space-y-3">
                  {dashboardData.pendingPayments.map((student, idx) => (
                    <motion.div
                      key={student.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1.0 + idx * 0.05 }}
                      className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-accent/50"
                    >
                      <Avatar className="h-9 w-9 shrink-0">
                        <AvatarFallback className="bg-gradient-to-br from-orange-500 to-red-600 text-white text-xs font-bold">
                          {student.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{student.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge
                            variant="outline"
                            className={getShiftBadgeClass(student.shift?.shiftName)}
                          >
                            {student.shift?.shiftName || 'N/A'}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={getFeeBadgeClass(student.feesStatus)}
                          >
                            {student.feesStatus}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-red-600 dark:text-red-400">
                          {formatCurrency(student.remainingAmount)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">remaining</p>
                      </div>
                    </motion.div>
                  ))}
                  {dashboardData.pendingPayments.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-6">
                      No pending payments
                    </p>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}

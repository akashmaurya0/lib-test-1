import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/dashboard — Dashboard statistics
export async function GET(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Student counts
    const [totalStudents, activeStudents, expiredStudents] = await Promise.all([
      db.student.count(),
      db.student.count({ where: { isActive: true } }),
      db.student.count({
        where: {
          isActive: true,
          expiryDate: { lt: new Date() },
        },
      }),
    ])

    // Revenue
    const allPayments = await db.payment.findMany({
      where: { status: 'Completed' },
      select: { amount: true, createdAt: true },
    })

    const totalRevenue = allPayments.reduce((sum, p) => sum + p.amount, 0)

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)
    const monthlyRevenue = allPayments
      .filter((p) => {
        const d = new Date(p.createdAt)
        return d >= startOfMonth && d <= endOfMonth
      })
      .reduce((sum, p) => sum + p.amount, 0)

    // Shift-wise occupancy
    const shifts = await db.shift.findMany({ where: { isActive: true } })
    const shiftWiseOccupancy = await Promise.all(
      shifts.map(async (shift) => {
        const occupiedSeats = await db.student.count({
          where: { shiftId: shift.id, isActive: true },
        })
        return {
          shiftId: shift.id,
          shiftName: shift.shiftName,
          totalSeats: shift.totalSeats,
          occupiedSeats,
          occupancyPercentage: shift.totalSeats > 0
            ? Math.round((occupiedSeats / shift.totalSeats) * 100)
            : 0,
        }
      })
    )

    // Recent admissions
    const recentAdmissions = await db.student.findMany({
      where: { isActive: true },
      orderBy: { joiningDate: 'desc' },
      take: 5,
      include: { shift: true },
    })

    // Pending payments
    const pendingPayments = await db.student.findMany({
      where: {
        feesStatus: { in: ['Unpaid', 'Partial'] },
        isActive: true,
      },
      orderBy: { remainingAmount: 'desc' },
      include: { shift: true },
    })

    // Attendance today
    const today = new Date()
    const todayStr = today.toISOString().split('T')[0]
    const startOfDay = new Date(todayStr)
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date(todayStr)
    endOfDay.setHours(23, 59, 59, 999)

    const todayAttendances = await db.attendance.findMany({
      where: { date: { gte: startOfDay, lt: new Date(endOfDay.getTime() + 1) } },
      include: {
        student: {
          select: { id: true, name: true, mobile: true, shift: { select: { shiftName: true } } },
        },
      },
    })

    const attendanceToday = {
      records: todayAttendances,
      summary: {
        total: todayAttendances.length,
        present: todayAttendances.filter((a) => a.status === 'Present').length,
        absent: todayAttendances.filter((a) => a.status === 'Absent').length,
        late: todayAttendances.filter((a) => a.status === 'Late').length,
      },
    }

    return NextResponse.json({
      totalStudents,
      activeStudents,
      expiredStudents,
      totalRevenue,
      monthlyRevenue,
      shiftWiseOccupancy,
      recentAdmissions,
      pendingPayments,
      attendanceToday,
    })
  } catch (error) {
    console.error('Error fetching dashboard:', error)
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 })
  }
}

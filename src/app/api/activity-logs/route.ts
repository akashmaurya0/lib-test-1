import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/activity-logs — List activity logs
export async function GET(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const action = searchParams.get('action') || undefined
    const moduleFilter = searchParams.get('module') || undefined
    const adminId = searchParams.get('adminId') || undefined
    const studentId = searchParams.get('studentId') || undefined
    const startDate = searchParams.get('startDate') || undefined
    const endDate = searchParams.get('endDate') || undefined
    const skip = (page - 1) * limit

    const where: Record<string, unknown> = {}
    if (action) where.action = action
    if (moduleFilter) where.module = moduleFilter
    if (adminId) where.adminId = adminId
    if (studentId) where.studentId = studentId
    if (startDate || endDate) {
      const createdAtFilter: Record<string, Date> = {}
      if (startDate) createdAtFilter.gte = new Date(startDate)
      if (endDate) createdAtFilter.lte = new Date(endDate)
      where.createdAt = createdAtFilter
    }

    const [logs, total] = await Promise.all([
      db.activityLog.findMany({
        where,
        include: {
          admin: { select: { id: true, name: true, email: true } },
          student: { select: { id: true, name: true, mobile: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.activityLog.count({ where }),
    ])

    return NextResponse.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error listing activity logs:', error)
    return NextResponse.json({ error: 'Failed to list activity logs' }, { status: 500 })
  }
}

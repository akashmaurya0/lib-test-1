import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/attendance — List attendance
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dateStr = searchParams.get('date') || new Date().toISOString().split('T')[0]
    const shiftId = searchParams.get('shiftId') || undefined
    const status = searchParams.get('status') || undefined
    const studentId = searchParams.get('studentId') || undefined
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const skip = (page - 1) * limit

    const startOfDay = new Date(dateStr)
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date(dateStr)
    endOfDay.setHours(23, 59, 59, 999)

    const where: Record<string, unknown> = {
      date: { gte: startOfDay, lt: new Date(endOfDay.getTime() + 1) },
    }
    if (shiftId) where.shiftId = shiftId
    if (status) where.status = status
    if (studentId) where.studentId = studentId

    const [attendances, total] = await Promise.all([
      db.attendance.findMany({
        where,
        include: {
          student: {
            select: {
              id: true,
              name: true,
              mobile: true,
              shift: { select: { shiftName: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.attendance.count({ where }),
    ])

    return NextResponse.json({
      attendances,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error listing attendance:', error)
    return NextResponse.json({ error: 'Failed to list attendance' }, { status: 500 })
  }
}

// POST /api/attendance — Mark attendance (check-in)
export async function POST(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { studentId, date, checkIn, status, shiftId } = body

    if (!studentId) {
      return NextResponse.json({ error: 'Student ID is required' }, { status: 400 })
    }

    const student = await db.student.findUnique({ where: { id: studentId } })
    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }
    if (!student.isActive) {
      return NextResponse.json({ error: 'Student is not active' }, { status: 400 })
    }

    // Check for duplicate attendance
    const attendanceDate = date ? new Date(date) : new Date()
    const dateStr = attendanceDate.toISOString().split('T')[0]
    const startOfDay = new Date(dateStr)
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date(dateStr)
    endOfDay.setHours(23, 59, 59, 999)

    const existingAttendance = await db.attendance.findFirst({
      where: {
        studentId,
        date: { gte: startOfDay, lt: new Date(endOfDay.getTime() + 1) },
      },
    })

    if (existingAttendance) {
      return NextResponse.json(
        { error: 'Attendance already marked for this student today' },
        { status: 409 }
      )
    }

    const attendance = await db.attendance.create({
      data: {
        studentId,
        date: attendanceDate,
        checkIn: checkIn ? new Date(checkIn) : new Date(),
        status: status || 'Present',
        shiftId: shiftId || student.shiftId,
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            mobile: true,
            shift: { select: { shiftName: true } },
          },
        },
      },
    })

    // Create activity log
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        studentId,
        action: 'CREATE',
        module: 'Attendance',
        details: `Attendance marked for ${student.name} on ${dateStr}`,
      },
    })

    return NextResponse.json({ message: 'Attendance marked successfully', attendance }, { status: 201 })
  } catch (error) {
    console.error('Error marking attendance:', error)
    return NextResponse.json({ error: 'Failed to mark attendance' }, { status: 500 })
  }
}

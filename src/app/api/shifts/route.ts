import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export async function GET(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const shifts = await db.shift.findMany({
      orderBy: { startTime: 'asc' },
      include: {
        _count: {
          select: { students: { where: { isActive: true } } },
        },
      },
    })

    return NextResponse.json(shifts)
  } catch (error) {
    console.error('List shifts error:', error)
    return NextResponse.json({ error: 'Failed to list shifts' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { shiftName, startTime, endTime, totalSeats, isActive } = body

    // Validate required fields
    if (!shiftName || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'Shift name, start time, and end time are required' },
        { status: 400 }
      )
    }

    // Validate HH:mm format
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/
    if (!timeRegex.test(startTime)) {
      return NextResponse.json(
        { error: 'Start time must be in HH:mm format' },
        { status: 400 }
      )
    }
    if (!timeRegex.test(endTime)) {
      return NextResponse.json(
        { error: 'End time must be in HH:mm format' },
        { status: 400 }
      )
    }

    // Check shiftName uniqueness
    const existing = await db.shift.findUnique({ where: { shiftName } })
    if (existing) {
      return NextResponse.json(
        { error: 'Shift name already exists' },
        { status: 409 }
      )
    }

    // Check time overlap with existing shifts
    const newStart = parseTimeToMinutes(startTime)
    const newEnd = parseTimeToMinutes(endTime)

    if (newStart >= newEnd) {
      return NextResponse.json(
        { error: 'Start time must be before end time' },
        { status: 400 }
      )
    }

    const existingShifts = await db.shift.findMany()
    for (const shift of existingShifts) {
      const existStart = parseTimeToMinutes(shift.startTime)
      const existEnd = parseTimeToMinutes(shift.endTime)
      // Two ranges [s1,e1] and [s2,e2] overlap if s1 < e2 && s2 < e1
      if (newStart < existEnd && existStart < newEnd) {
        return NextResponse.json(
          { error: `Time range overlaps with existing shift "${shift.shiftName}" (${shift.startTime}-${shift.endTime})` },
          { status: 409 }
        )
      }
    }

    const seats = totalSeats || 50

    // Create shift
    const shift = await db.shift.create({
      data: {
        shiftName,
        startTime,
        endTime,
        totalSeats: seats,
        availableSeats: seats,
        isActive: isActive !== undefined ? isActive : true,
      },
    })

    // Create ActivityLog
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'CREATE',
        module: 'Shift',
        details: `Shift ${shiftName} created`,
      },
    })

    return NextResponse.json(
      { message: 'Shift created successfully', shift },
      { status: 201 }
    )
  } catch (error) {
    console.error('Create shift error:', error)
    return NextResponse.json({ error: 'Failed to create shift' }, { status: 500 })
  }
}

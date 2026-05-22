import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const shift = await db.shift.findUnique({
      where: { id },
      include: {
        students: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            mobile: true,
            seatNumber: true,
            feesStatus: true,
          },
        },
      },
    })

    if (!shift) {
      return NextResponse.json({ error: 'Shift not found' }, { status: 404 })
    }

    return NextResponse.json({ shift })
  } catch (error) {
    console.error('Get shift error:', error)
    return NextResponse.json({ error: 'Failed to get shift' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { shiftName, startTime, endTime, totalSeats, isActive } = body

    // Get current shift
    const currentShift = await db.shift.findUnique({ where: { id } })
    if (!currentShift) {
      return NextResponse.json({ error: 'Shift not found' }, { status: 404 })
    }

    // Validate HH:mm format if provided
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/
    if (startTime && !timeRegex.test(startTime)) {
      return NextResponse.json(
        { error: 'Start time must be in HH:mm format' },
        { status: 400 }
      )
    }
    if (endTime && !timeRegex.test(endTime)) {
      return NextResponse.json(
        { error: 'End time must be in HH:mm format' },
        { status: 400 }
      )
    }

    // Check name uniqueness if changed
    if (shiftName && shiftName !== currentShift.shiftName) {
      const existing = await db.shift.findUnique({ where: { shiftName } })
      if (existing) {
        return NextResponse.json(
          { error: 'Shift name already exists' },
          { status: 409 }
        )
      }
    }

    // If totalSeats changed, ensure totalSeats >= active student count
    const newTotalSeats = totalSeats !== undefined ? totalSeats : currentShift.totalSeats
    const occupiedSeats = await db.student.count({
      where: { shiftId: id, isActive: true },
    })

    if (newTotalSeats < occupiedSeats) {
      return NextResponse.json(
        { error: `Cannot reduce total seats below ${occupiedSeats} (active students)` },
        { status: 400 }
      )
    }

    // Recalculate availableSeats
    const availableSeats = newTotalSeats - occupiedSeats

    // Build update data
    const updateData: Record<string, unknown> = {
      availableSeats,
    }

    if (shiftName !== undefined) updateData.shiftName = shiftName
    if (startTime !== undefined) updateData.startTime = startTime
    if (endTime !== undefined) updateData.endTime = endTime
    if (totalSeats !== undefined) updateData.totalSeats = totalSeats
    if (isActive !== undefined) updateData.isActive = isActive

    // Update shift
    const shift = await db.shift.update({
      where: { id },
      data: updateData,
    })

    // Create ActivityLog
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'UPDATE',
        module: 'Shift',
        details: `Shift ${shift.shiftName} updated`,
      },
    })

    return NextResponse.json({
      message: 'Shift updated successfully',
      shift,
    })
  } catch (error) {
    console.error('Update shift error:', error)
    return NextResponse.json({ error: 'Failed to update shift' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const shift = await db.shift.findUnique({
      where: { id },
      include: {
        _count: {
          select: { students: { where: { isActive: true } } },
        },
      },
    })

    if (!shift) {
      return NextResponse.json({ error: 'Shift not found' }, { status: 404 })
    }

    // Check no active students assigned
    if (shift._count.students > 0) {
      return NextResponse.json(
        { error: 'Cannot delete shift with active students assigned' },
        { status: 400 }
      )
    }

    // Hard delete
    await db.shift.delete({ where: { id } })

    // Create ActivityLog
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'DELETE',
        module: 'Shift',
        details: `Shift ${shift.shiftName} deleted`,
      },
    })

    return NextResponse.json({ message: 'Shift deleted successfully' })
  } catch (error) {
    console.error('Delete shift error:', error)
    return NextResponse.json({ error: 'Failed to delete shift' }, { status: 500 })
  }
}

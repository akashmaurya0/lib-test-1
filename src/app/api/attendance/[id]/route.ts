import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// PUT /api/attendance/[id] — Update attendance (check-out)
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
    const { checkOut, status } = body

    const existingAttendance = await db.attendance.findUnique({
      where: { id },
      include: { student: { select: { name: true } } },
    })

    if (!existingAttendance) {
      return NextResponse.json({ error: 'Attendance record not found' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (checkOut !== undefined) updateData.checkOut = new Date(checkOut)
    if (status !== undefined) updateData.status = status

    const attendance = await db.attendance.update({
      where: { id },
      data: updateData,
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
        studentId: existingAttendance.studentId,
        action: 'UPDATE',
        module: 'Attendance',
        details: `Attendance updated for ${existingAttendance.student.name}`,
      },
    })

    return NextResponse.json({ message: 'Attendance updated successfully', attendance })
  } catch (error) {
    console.error('Error updating attendance:', error)
    return NextResponse.json({ error: 'Failed to update attendance' }, { status: 500 })
  }
}

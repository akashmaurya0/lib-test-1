import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

function shiftsConflict(s1: string, s2: string): boolean {
  if (s1 === 'Both' || s2 === 'Both') return true
  if (s1 === 'Morning' && s2 === 'Morning') return true
  if (s1 === 'Noon' && s2 === 'Noon') return true
  return false
}

export { shiftsConflict }

export async function GET(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const shiftId = searchParams.get('shiftId') || ''
    const feesStatus = searchParams.get('feesStatus') || ''
    const gender = searchParams.get('gender') || ''
    const isActive = searchParams.get('isActive')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)
    const sortBy = searchParams.get('sortBy') || 'createdAt'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    // Build where clause
    const where: Record<string, unknown> = {}

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { mobile: { contains: search } },
        { email: { contains: search } },
        { aadhaarNumber: { contains: search } },
      ]
    }

    if (shiftId) {
      where.shiftId = shiftId
    }

    if (feesStatus) {
      where.feesStatus = feesStatus
    }

    if (gender) {
      where.gender = gender
    }

    if (isActive !== null && isActive !== '') {
      where.isActive = isActive === 'true'
    }

    // Validate sort field
    const validSortFields = ['name', 'createdAt', 'joiningDate', 'feesStatus']
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt'
    const sortDir = sortOrder === 'asc' ? 'asc' : 'desc'

    // Get total count
    const total = await db.student.count({ where })
    const totalPages = Math.ceil(total / limit)

    // Get students
    const students = await db.student.findMany({
      where,
      include: { shift: true },
      orderBy: { [sortField]: sortDir },
      skip: (page - 1) * limit,
      take: limit,
    })

    return NextResponse.json({
      students,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    })
  } catch (error) {
    console.error('List students error:', error)
    return NextResponse.json({ error: 'Failed to list students' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      name,
      mobile,
      shiftId,
      seatNumber,
      totalFees,
      amountPaid,
      gender,
      email,
      address,
      aadhaarNumber,
      joiningDate,
      notes,
      profilePhoto,
    } = body

    // Validate required fields
    if (!name || !mobile) {
      return NextResponse.json(
        { error: 'Name and mobile are required' },
        { status: 400 }
      )
    }

    // Check shift exists
    const shift = shiftId
      ? await db.shift.findUnique({ where: { id: shiftId } })
      : null
    if (shiftId && !shift) {
      return NextResponse.json({ error: 'Shift not found' }, { status: 404 })
    }

    // Check seat conflict if seatNumber and shiftId provided
    if (seatNumber && shiftId && shift) {
      const studentsOnSeat = await db.student.findMany({
        where: {
          seatNumber,
          isActive: true,
        },
        include: { shift: true },
      })

      const conflictingStudents = studentsOnSeat.filter((s) =>
        shiftsConflict(shift.shiftName, s.shift?.shiftName || '')
      )

      if (conflictingStudents.length > 0) {
        return NextResponse.json(
          {
            error: `Seat conflict: ${conflictingStudents.map((s) => s.name).join(', ')} already assigned to this seat in a conflicting shift`,
          },
          { status: 409 }
        )
      }
    }

    // Decrement shift.availableSeats
    if (shiftId && shift) {
      if (shift.availableSeats <= 0) {
        return NextResponse.json(
          { error: 'No seats available in this shift' },
          { status: 400 }
        )
      }
      await db.shift.update({
        where: { id: shiftId },
        data: { availableSeats: { decrement: 1 } },
      })
    }

    // Calculate feesStatus and remainingAmount
    const paidAmount = amountPaid || 0
    const totalAmount = totalFees || 0
    let feesStatus = 'Unpaid'
    if (paidAmount >= totalAmount && totalAmount > 0) {
      feesStatus = 'Paid'
    } else if (paidAmount > 0 && paidAmount < totalAmount) {
      feesStatus = 'Partial'
    }
    const remainingAmount = Math.max(0, totalAmount - paidAmount)

    // Generate QR code JSON
    const qrCode = JSON.stringify({ name, mobile, shift: shift?.shiftName || '', seatNumber: seatNumber || null })

    // Create student
    const student = await db.student.create({
      data: {
        name,
        mobile,
        shiftId: shiftId || null,
        seatNumber: seatNumber || null,
        totalFees: totalAmount,
        amountPaid: paidAmount,
        remainingAmount,
        feesStatus,
        gender: gender || null,
        email: email || null,
        address: address || null,
        aadhaarNumber: aadhaarNumber || null,
        joiningDate: joiningDate ? new Date(joiningDate) : new Date(),
        notes: notes || null,
        profilePhoto: profilePhoto || null,
        qrCode,
        isActive: true,
      },
      include: { shift: true },
    })

    // Create ActivityLog
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        studentId: student.id,
        action: 'CREATE',
        module: 'Student',
        details: `Student ${name} created`,
      },
    })

    return NextResponse.json(
      { message: 'Student created successfully', student },
      { status: 201 }
    )
  } catch (error) {
    console.error('Create student error:', error)
    return NextResponse.json({ error: 'Failed to create student' }, { status: 500 })
  }
}

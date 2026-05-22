import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

function shiftsConflict(shiftA: string, shiftB: string): boolean {
  // "Both" conflicts with everything
  if (shiftA === 'Both' || shiftB === 'Both') return true
  // Same shift conflicts
  if (shiftA === shiftB) return true
  // Morning conflicts with Morning and Both (already covered above)
  // Noon conflicts with Noon and Both (already covered above)
  // Morning + Noon don't conflict
  return false
}

// GET /api/seats — Seat availability
export async function GET(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const shiftId = searchParams.get('shiftId')

    if (!shiftId) {
      return NextResponse.json({ error: 'shiftId is required' }, { status: 400 })
    }

    const shift = await db.shift.findUnique({ where: { id: shiftId } })
    if (!shift) {
      return NextResponse.json({ error: 'Shift not found' }, { status: 404 })
    }

    // Get all active students with their seats and shifts
    const activeStudents = await db.student.findMany({
      where: {
        isActive: true,
        seatNumber: { not: null },
      },
      include: {
        shift: { select: { shiftName: true } },
      },
    })

    // Build a map: seatNumber → students on that seat
    const seatMap = new Map<number, typeof activeStudents>()
    for (const student of activeStudents) {
      const seat = student.seatNumber!
      if (!seatMap.has(seat)) {
        seatMap.set(seat, [])
      }
      seatMap.get(seat)!.push(student)
    }

    const seats = []
    for (let number = 1; number <= shift.totalSeats; number++) {
      const studentsOnSeat = seatMap.get(number) || []
      const occupiedBy = studentsOnSeat.map((s) => ({
        id: s.id,
        name: s.name,
        shiftName: s.shift?.shiftName || 'Unknown',
      }))

      const occupiedShifts = occupiedBy.map((s) => s.shiftName)

      // Determine if seat is occupied for the requested shift
      let isOccupied = false
      for (const studentShift of occupiedShifts) {
        if (shiftsConflict(shift.shiftName, studentShift)) {
          isOccupied = true
          break
        }
      }

      seats.push({
        number,
        status: isOccupied ? 'occupied' : 'available',
        occupiedBy,
        occupiedShifts,
      })
    }

    const total = shift.totalSeats
    const occupied = seats.filter((s) => s.status === 'occupied').length
    const available = total - occupied

    return NextResponse.json({
      seats,
      shift,
      stats: { total, available, occupied },
    })
  } catch (error) {
    console.error('Error fetching seats:', error)
    return NextResponse.json({ error: 'Failed to fetch seat data' }, { status: 500 })
  }
}

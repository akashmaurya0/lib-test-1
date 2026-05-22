import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/payments/student/[studentId] — Get student's payments
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    const { studentId } = await params

    const student = await db.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        name: true,
        totalFees: true,
        amountPaid: true,
        remainingAmount: true,
        feesStatus: true,
      },
    })

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    const payments = await db.payment.findMany({
      where: { studentId },
      orderBy: { paymentDate: 'desc' },
    })

    return NextResponse.json({ student, payments })
  } catch (error) {
    console.error('Error fetching student payments:', error)
    return NextResponse.json({ error: 'Failed to fetch student payments' }, { status: 500 })
  }
}

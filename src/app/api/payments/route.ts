// import { NextRequest, NextResponse } from 'next/server'
// import { db } from '@/lib/db'
// import { getAuthUser } from '@/lib/auth'
// import { randomUUID } from 'crypto'

// // GET /api/payments — List payments
// export async function GET(request: NextRequest) {
//   try {
//     const { searchParams } = new URL(request.url)
//     const studentId = searchParams.get('studentId') || undefined
//     const status = searchParams.get('status') || undefined
//     const paymentMethod = searchParams.get('paymentMethod') || undefined
//     const paymentMonth = searchParams.get('paymentMonth') || undefined
//     const startDate = searchParams.get('startDate') || undefined
//     const endDate = searchParams.get('endDate') || undefined
//     const page = parseInt(searchParams.get('page') || '1', 10)
//     const limit = parseInt(searchParams.get('limit') || '10', 10)
//     const skip = (page - 1) * limit

//     const where: Record<string, unknown> = {}
//     if (studentId) where.studentId = studentId
//     if (status) where.status = status
//     if (paymentMethod) where.paymentMethod = paymentMethod
//     if (paymentMonth) where.paymentMonth = paymentMonth
//     if (startDate || endDate) {
//       const paymentDateFilter: Record<string, Date> = {}
//       if (startDate) paymentDateFilter.gte = new Date(startDate)
//       if (endDate) paymentDateFilter.lte = new Date(endDate)
//       where.paymentDate = paymentDateFilter
//     }

//     const [payments, total] = await Promise.all([
//       db.payment.findMany({
//         where,
//         include: {
//           student: { select: { id: true, name: true, mobile: true, email: true } },
//         },
//         orderBy: { paymentDate: 'desc' },
//         skip,
//         take: limit,
//       }),
//       db.payment.count({ where }),
//     ])

//     return NextResponse.json({
//       payments,
//       pagination: {
//         page,
//         limit,
//         total,
//         totalPages: Math.ceil(total / limit),
//       },
//     })
//   } catch (error) {
//     console.error('Error listing payments:', error)
//     return NextResponse.json({ error: 'Failed to list payments' }, { status: 500 })
//   }
// }

// // POST /api/payments — Create payment
// export async function POST(request: NextRequest) {
//   try {
//     const admin = await getAuthUser(request)
//     if (!admin) {
//       return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//     }

//     const body = await request.json()
//     const { studentId, amount, paymentDate, paymentMonth, paymentMethod, status, remarks } = body

//     if (!studentId) {
//       return NextResponse.json({ error: 'Student ID is required' }, { status: 400 })
//     }
//     if (!amount || amount <= 0) {
//       return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 })
//     }

//     const student = await db.student.findUnique({ where: { id: studentId } })
//     if (!student) {
//       return NextResponse.json({ error: 'Student not found' }, { status: 404 })
//     }

//     const receiptNumber = `RCP-${Date.now()}-${randomUUID().slice(0, 8)}`

//     const payment = await db.payment.create({
//       data: {
//         studentId,
//         amount,
//         paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
//         paymentMonth,
//         paymentMethod: paymentMethod || 'Cash',
//         status: status || 'Completed',
//         receiptNumber,
//         remarks,
//       },
//       include: {
//         student: { select: { id: true, name: true, mobile: true, email: true } },
//       },
//     })

//     // Auto-update student fee info
//     const newAmountPaid = student.amountPaid + payment.amount
//     const newRemainingAmount = Math.max(0, student.totalFees - newAmountPaid)
//     const newFeesStatus = newAmountPaid >= student.totalFees ? 'Paid' : newAmountPaid > 0 ? 'Partial' : 'Unpaid'

//     await db.student.update({
//       where: { id: studentId },
//       data: {
//         amountPaid: newAmountPaid,
//         remainingAmount: newRemainingAmount,
//         feesStatus: newFeesStatus,
//         paidMonth: payment.paymentMonth,
//       },
//     })

//     // Create activity log
//     await db.activityLog.create({
//       data: {
//         adminId: admin.id,
//         studentId,
//         action: 'PAYMENT',
//         module: 'Payment',
//         details: `Payment of ₹${amount} recorded for ${student.name} (Receipt: ${receiptNumber})`,
//       },
//     })

//     return NextResponse.json({ message: 'Payment created successfully', payment }, { status: 201 })
//   } catch (error) {
//     console.error('Error creating payment:', error)
//     return NextResponse.json({ error: 'Failed to create payment' }, { status: 500 })
//   }
// }
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { randomUUID } from 'crypto'

// GET /api/payments — List payments
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get('studentId') || undefined
    const status = searchParams.get('status') || undefined
    const paymentMethod = searchParams.get('paymentMethod') || undefined
    const paymentMonth = searchParams.get('paymentMonth') || undefined
    const startDate = searchParams.get('startDate') || undefined
    const endDate = searchParams.get('endDate') || undefined
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)
    const skip = (page - 1) * limit

    const where: Record<string, unknown> = {}
    if (studentId) where.studentId = studentId
    if (status) where.status = status
    if (paymentMethod) where.paymentMethod = paymentMethod
    if (paymentMonth) where.paymentMonth = paymentMonth
    if (startDate || endDate) {
      const paymentDateFilter: Record<string, Date> = {}
      if (startDate) paymentDateFilter.gte = new Date(startDate)
      if (endDate) paymentDateFilter.lte = new Date(endDate)
      where.paymentDate = paymentDateFilter
    }

    const [payments, total] = await Promise.all([
      db.payment.findMany({
        where,
        include: {
          student: { select: { id: true, name: true, mobile: true, email: true } },
        },
        orderBy: { paymentDate: 'desc' },
        skip,
        take: limit,
      }),
      db.payment.count({ where }),
    ])

    return NextResponse.json({
      payments,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    })
  } catch (error) {
    console.error('Error listing payments:', error)
    return NextResponse.json({ error: 'Failed to list payments' }, { status: 500 })
  }
}

// POST /api/payments — Create payment
export async function POST(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { studentId, amount, paymentDate, paymentMonth, paymentMethod, status, remarks } = body

    if (!studentId) {
      return NextResponse.json({ error: 'Student ID is required' }, { status: 400 })
    }
    if (!amount || amount <= 0) {
      return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 })
    }

    const student = await db.student.findUnique({
      where: { id: studentId },
      include: { shift: true },
    })
    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    // Save old fee status before update
    const oldFeesStatus = student.feesStatus

    const receiptNumber = `RCP-${Date.now()}-${randomUUID().slice(0, 8)}`

    const payment = await db.payment.create({
      data: {
        studentId,
        amount,
        paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
        paymentMonth,
        paymentMethod: paymentMethod || 'Cash',
        status: status || 'Completed',
        receiptNumber,
        remarks,
      },
      include: {
        student: { select: { id: true, name: true, mobile: true, email: true } },
      },
    })

    // Auto-update student fee info
    const newAmountPaid = student.amountPaid + payment.amount
    const newRemainingAmount = Math.max(0, student.totalFees - newAmountPaid)
    const newFeesStatus = newAmountPaid >= student.totalFees ? 'Paid' : newAmountPaid > 0 ? 'Partial' : 'Unpaid'

    await db.student.update({
      where: { id: studentId },
      data: {
        amountPaid: newAmountPaid,
        remainingAmount: newRemainingAmount,
        feesStatus: newFeesStatus,
        paidMonth: payment.paymentMonth,
      },
    })

    // Create activity log
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        studentId,
        action: 'PAYMENT',
        module: 'Payment',
        details: `Payment of ₹${amount} recorded for ${student.name} (Receipt: ${receiptNumber})`,
      },
    })

    // Get the updated student with shift for full details
    const studentWithShift = await db.student.findUnique({
      where: { id: studentId },
      include: { shift: true },
    })

    if (studentWithShift) {
      // 1. Send payment confirmation email with FULL student info
      ;(await import("@/lib/email")).sendPaymentConfirmationEmail(
        {
          name: studentWithShift.name, email: studentWithShift.email, mobile: studentWithShift.mobile,
          seatNumber: studentWithShift.seatNumber, shift: studentWithShift.shift,
          totalFees: studentWithShift.totalFees, amountPaid: studentWithShift.amountPaid,
          remainingAmount: studentWithShift.remainingAmount, feesStatus: studentWithShift.feesStatus,
          joiningDate: studentWithShift.joiningDate, paidMonth: studentWithShift.paidMonth,
          address: studentWithShift.address, gender: studentWithShift.gender,
          expiryDate: studentWithShift.expiryDate, aadhaarNumber: studentWithShift.aadhaarNumber,
          isActive: studentWithShift.isActive,
        },
        {
          amount: payment.amount, paymentDate: payment.paymentDate,
          paymentMonth: payment.paymentMonth, paymentMethod: payment.paymentMethod,
          receiptNumber: payment.receiptNumber, remarks: payment.remarks,
        },
        { totalFees: studentWithShift.totalFees, amountPaid: newAmountPaid, remainingAmount: newRemainingAmount }
      ).catch((err) => console.error('Failed to send payment email:', err))

      // 2. Send payment confirmation WhatsApp
      ;(await import("@/lib/whatsapp")).sendPaymentConfirmationWhatsApp(
        { name: studentWithShift.name, mobile: studentWithShift.mobile },
        {
          amount: payment.amount, paymentDate: payment.paymentDate,
          paymentMonth: payment.paymentMonth, paymentMethod: payment.paymentMethod,
          receiptNumber: payment.receiptNumber,
        },
        { totalFees: studentWithShift.totalFees, amountPaid: newAmountPaid, remainingAmount: newRemainingAmount }
      ).catch((err) => console.error('Failed to send payment WhatsApp:', err))

      // 3. If fee status ALSO changed due to this payment, send fee status change email
      if (newFeesStatus !== oldFeesStatus) {
        ;(await import("@/lib/email")).sendFeeStatusChangeEmail(
          {
            name: studentWithShift.name, email: studentWithShift.email, mobile: studentWithShift.mobile,
            seatNumber: studentWithShift.seatNumber, shift: studentWithShift.shift,
            totalFees: studentWithShift.totalFees, amountPaid: studentWithShift.amountPaid,
            remainingAmount: studentWithShift.remainingAmount, feesStatus: studentWithShift.feesStatus,
            joiningDate: studentWithShift.joiningDate, paidMonth: studentWithShift.paidMonth,
            address: studentWithShift.address, gender: studentWithShift.gender,
            expiryDate: studentWithShift.expiryDate, aadhaarNumber: studentWithShift.aadhaarNumber,
            isActive: studentWithShift.isActive,
          },
          oldFeesStatus, newFeesStatus,
          { totalFees: studentWithShift.totalFees, amountPaid: newAmountPaid, remainingAmount: newRemainingAmount }
        ).catch((err) => console.error('Failed to send fee status change email:', err))
      }
    }

    return NextResponse.json({ message: 'Payment created successfully', payment }, { status: 201 })
  } catch (error) {
    console.error('Error creating payment:', error)
    return NextResponse.json({ error: 'Failed to create payment' }, { status: 500 })
  }
}
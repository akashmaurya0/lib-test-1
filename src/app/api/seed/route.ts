import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST() {
  try {
    // Wipe all data in order respecting foreign keys
    await db.activityLog.deleteMany()
    await db.attendance.deleteMany()
    await db.payment.deleteMany()
    await db.student.deleteMany()
    await db.shift.deleteMany()
    await db.setting.deleteMany()
    await db.admin.deleteMany()

    // Create default superadmin
    const hashedPassword = await bcrypt.hash('admin123', 12)
    const admin = await db.admin.create({
      data: {
        name: 'Super Admin',
        email: 'admin@library.com',
        password: hashedPassword,
        role: 'superadmin',
        isActive: true,
      },
    })

    // Create shifts
    const morningShift = await db.shift.create({
      data: {
        shiftName: 'Morning',
        startTime: '06:00',
        endTime: '12:00',
        totalSeats: 50,
        availableSeats: 50,
        isActive: true,
      },
    })

    const noonShift = await db.shift.create({
      data: {
        shiftName: 'Noon',
        startTime: '12:00',
        endTime: '18:00',
        totalSeats: 50,
        availableSeats: 50,
        isActive: true,
      },
    })

    const bothShift = await db.shift.create({
      data: {
        shiftName: 'Both',
        startTime: '06:00',
        endTime: '18:00',
        totalSeats: 50,
        availableSeats: 50,
        isActive: true,
      },
    })

    // Create sample students
    const currentMonth = new Date().toISOString().slice(0, 7)

    const student1 = await db.student.create({
      data: {
        name: 'Aarav Sharma',
        mobile: '9876543210',
        shiftId: morningShift.id,
        seatNumber: 1,
        feesStatus: 'Paid',
        totalFees: 350,
        amountPaid: 350,
        remainingAmount: 0,
        gender: 'Male',
        isActive: true,
      },
    })
    await db.shift.update({ where: { id: morningShift.id }, data: { availableSeats: { decrement: 1 } } })

    const student2 = await db.student.create({
      data: {
        name: 'Priya Patel',
        mobile: '9876543211',
        shiftId: morningShift.id,
        seatNumber: 2,
        feesStatus: 'Unpaid',
        totalFees: 350,
        amountPaid: 0,
        remainingAmount: 350,
        gender: 'Female',
        isActive: true,
      },
    })
    await db.shift.update({ where: { id: morningShift.id }, data: { availableSeats: { decrement: 1 } } })

    const student3 = await db.student.create({
      data: {
        name: 'Rohit Kumar',
        mobile: '9876543212',
        shiftId: morningShift.id,
        seatNumber: 3,
        feesStatus: 'Partial',
        totalFees: 350,
        amountPaid: 150,
        remainingAmount: 200,
        gender: 'Male',
        isActive: true,
      },
    })
    await db.shift.update({ where: { id: morningShift.id }, data: { availableSeats: { decrement: 1 } } })

    const student4 = await db.student.create({
      data: {
        name: 'Anita Desai',
        mobile: '9876543213',
        shiftId: noonShift.id,
        seatNumber: 1,
        feesStatus: 'Paid',
        totalFees: 350,
        amountPaid: 350,
        remainingAmount: 0,
        gender: 'Female',
        isActive: true,
      },
    })
    await db.shift.update({ where: { id: noonShift.id }, data: { availableSeats: { decrement: 1 } } })

    const student5 = await db.student.create({
      data: {
        name: 'Vikram Singh',
        mobile: '9876543214',
        shiftId: noonShift.id,
        seatNumber: 2,
        feesStatus: 'Unpaid',
        totalFees: 350,
        amountPaid: 0,
        remainingAmount: 350,
        gender: 'Male',
        isActive: true,
      },
    })
    await db.shift.update({ where: { id: noonShift.id }, data: { availableSeats: { decrement: 1 } } })

    const student6 = await db.student.create({
      data: {
        name: 'Neha Gupta',
        mobile: '9876543215',
        shiftId: bothShift.id,
        seatNumber: 1,
        feesStatus: 'Paid',
        totalFees: 600,
        amountPaid: 600,
        remainingAmount: 0,
        gender: 'Female',
        isActive: true,
      },
    })
    await db.shift.update({ where: { id: bothShift.id }, data: { availableSeats: { decrement: 1 } } })

    const student7 = await db.student.create({
      data: {
        name: 'Arjun Reddy',
        mobile: '9876543216',
        shiftId: bothShift.id,
        seatNumber: 2,
        feesStatus: 'Partial',
        totalFees: 600,
        amountPaid: 300,
        remainingAmount: 300,
        gender: 'Male',
        isActive: true,
      },
    })
    await db.shift.update({ where: { id: bothShift.id }, data: { availableSeats: { decrement: 1 } } })

    const student8 = await db.student.create({
      data: {
        name: 'Kavita Nair',
        mobile: '9876543217',
        shiftId: bothShift.id,
        seatNumber: 3,
        feesStatus: 'Unpaid',
        totalFees: 600,
        amountPaid: 0,
        remainingAmount: 600,
        gender: 'Female',
        isActive: true,
      },
    })
    await db.shift.update({ where: { id: bothShift.id }, data: { availableSeats: { decrement: 1 } } })

    // Create payments for paid students (1, 4, 6)
    const payments = []
    payments.push(
      await db.payment.create({
        data: {
          studentId: student1.id,
          amount: 350,
          paymentMonth: currentMonth,
          paymentMethod: 'Cash',
          status: 'Completed',
          receiptNumber: `RCP-${Date.now()}-1`,
        },
      })
    )
    payments.push(
      await db.payment.create({
        data: {
          studentId: student4.id,
          amount: 350,
          paymentMonth: currentMonth,
          paymentMethod: 'Cash',
          status: 'Completed',
          receiptNumber: `RCP-${Date.now()}-4`,
        },
      })
    )
    payments.push(
      await db.payment.create({
        data: {
          studentId: student6.id,
          amount: 600,
          paymentMonth: currentMonth,
          paymentMethod: 'Cash',
          status: 'Completed',
          receiptNumber: `RCP-${Date.now()}-6`,
        },
      })
    )

    // Create payments for partial students (3, 7)
    payments.push(
      await db.payment.create({
        data: {
          studentId: student3.id,
          amount: 150,
          paymentMonth: currentMonth,
          paymentMethod: 'Cash',
          status: 'Completed',
          receiptNumber: `RCP-${Date.now()}-3`,
        },
      })
    )
    payments.push(
      await db.payment.create({
        data: {
          studentId: student7.id,
          amount: 300,
          paymentMonth: currentMonth,
          paymentMethod: 'Cash',
          status: 'Completed',
          receiptNumber: `RCP-${Date.now()}-7`,
        },
      })
    )

    // Create default settings
    const settingsData = [
      { key: 'libraryName', value: 'Ishika Digital Library' },
      { key: 'libraryAddress', value: '123 Book Street, Knowledge City' },
      { key: 'libraryPhone', value: '+91-9876543210' },
      { key: 'libraryEmail', value: 'info@librasync.com' },
      { key: 'morningShiftFee', value: '350' },
      { key: 'noonShiftFee', value: '350' },
      { key: 'bothShiftFee', value: '600' },
      { key: 'currency', value: 'INR' },
      { key: 'attendanceGraceTime', value: '15' },
      { key: 'expiryWarningDays', value: '7' },
    ]

    const settings = []
    for (const s of settingsData) {
      settings.push(await db.setting.create({ data: s }))
    }

    return NextResponse.json({
      message: 'Database seeded successfully',
      counts: {
        admins: 1,
        shifts: 3,
        students: 8,
        payments: payments.length,
        settings: settings.length,
      },
    })
  } catch (error) {
    console.error('Seed error:', error)
    return NextResponse.json({ error: 'Failed to seed database' }, { status: 500 })
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import * as XLSX from 'xlsx'

// GET /api/backup/excel — Export Excel backup (superadmin only)
export async function GET(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (admin.role !== 'superadmin') {
      return NextResponse.json({ error: 'Only superadmin can export backup' }, { status: 403 })
    }

    const [admins, shifts, students, payments, attendance, settings] = await Promise.all([
      db.admin.findMany({ select: { id: true, name: true, email: true, role: true, phone: true, isActive: true, lastLogin: true, createdAt: true, updatedAt: true } }),
      db.shift.findMany(),
      db.student.findMany(),
      db.payment.findMany(),
      db.attendance.findMany(),
      db.setting.findMany(),
    ])

    const workbook = XLSX.utils.book_new()

    // Summary sheet
    const summaryData = [
      ['Ishika Digital Library - Backup'],
      ['Export Date', new Date().toISOString()],
      ['Exported By', admin.name],
      [],
      ['Data Counts'],
      ['Admins', admins.length],
      ['Shifts', shifts.length],
      ['Students', students.length],
      ['Payments', payments.length],
      ['Attendance', attendance.length],
      ['Settings', settings.length],
    ]
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData)
    summarySheet['!cols'] = [{ wch: 30 }, { wch: 30 }]
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary')

    // Students sheet
    const studentsData = students.map((s) => ({
      ID: s.id,
      Name: s.name,
      Mobile: s.mobile,
      Email: s.email,
      SeatNumber: s.seatNumber,
      ShiftID: s.shiftId,
      JoiningDate: s.joiningDate,
      PaidMonth: s.paidMonth,
      ExpiryDate: s.expiryDate,
      Address: s.address,
      Gender: s.gender,
      ProfilePhoto: s.profilePhoto,
      AadhaarNumber: s.aadhaarNumber,
      FeesStatus: s.feesStatus,
      AmountPaid: s.amountPaid,
      RemainingAmount: s.remainingAmount,
      TotalFees: s.totalFees,
      Notes: s.notes,
      IsActive: s.isActive,
      QRCode: s.qrCode,
      CreatedAt: s.createdAt,
      UpdatedAt: s.updatedAt,
    }))
    const studentsSheet = XLSX.utils.json_to_sheet(studentsData)
    studentsSheet['!cols'] = [
      { wch: 25 }, { wch: 25 }, { wch: 15 }, { wch: 25 }, { wch: 12 },
      { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 20 }, { wch: 30 },
      { wch: 10 }, { wch: 30 }, { wch: 15 }, { wch: 12 }, { wch: 12 },
      { wch: 15 }, { wch: 12 }, { wch: 30 }, { wch: 10 }, { wch: 30 },
      { wch: 20 }, { wch: 20 },
    ]
    XLSX.utils.book_append_sheet(workbook, studentsSheet, 'Students')

    // Shifts sheet
    const shiftsData = shifts.map((s) => ({
      ID: s.id,
      ShiftName: s.shiftName,
      StartTime: s.startTime,
      EndTime: s.endTime,
      TotalSeats: s.totalSeats,
      AvailableSeats: s.availableSeats,
      IsActive: s.isActive,
      CreatedAt: s.createdAt,
      UpdatedAt: s.updatedAt,
    }))
    const shiftsSheet = XLSX.utils.json_to_sheet(shiftsData)
    shiftsSheet['!cols'] = [
      { wch: 25 }, { wch: 20 }, { wch: 10 }, { wch: 10 },
      { wch: 12 }, { wch: 15 }, { wch: 10 }, { wch: 20 }, { wch: 20 },
    ]
    XLSX.utils.book_append_sheet(workbook, shiftsSheet, 'Shifts')

    // Payments sheet
    const paymentsData = payments.map((p) => ({
      ID: p.id,
      StudentID: p.studentId,
      Amount: p.amount,
      PaymentDate: p.paymentDate,
      PaymentMonth: p.paymentMonth,
      PaymentMethod: p.paymentMethod,
      Status: p.status,
      ReceiptNumber: p.receiptNumber,
      Remarks: p.remarks,
      CreatedAt: p.createdAt,
      UpdatedAt: p.updatedAt,
    }))
    const paymentsSheet = XLSX.utils.json_to_sheet(paymentsData)
    paymentsSheet['!cols'] = [
      { wch: 25 }, { wch: 25 }, { wch: 12 }, { wch: 20 }, { wch: 15 },
      { wch: 15 }, { wch: 12 }, { wch: 30 }, { wch: 30 }, { wch: 20 }, { wch: 20 },
    ]
    XLSX.utils.book_append_sheet(workbook, paymentsSheet, 'Payments')

    // Attendance sheet
    const attendanceData = attendance.map((a) => ({
      ID: a.id,
      StudentID: a.studentId,
      Date: a.date,
      CheckIn: a.checkIn,
      CheckOut: a.checkOut,
      Status: a.status,
      ShiftID: a.shiftId,
      CreatedAt: a.createdAt,
      UpdatedAt: a.updatedAt,
    }))
    const attendanceSheet = XLSX.utils.json_to_sheet(attendanceData)
    attendanceSheet['!cols'] = [
      { wch: 25 }, { wch: 25 }, { wch: 20 }, { wch: 20 },
      { wch: 20 }, { wch: 12 }, { wch: 25 }, { wch: 20 }, { wch: 20 },
    ]
    XLSX.utils.book_append_sheet(workbook, attendanceSheet, 'Attendance')

    // Settings sheet
    const settingsData = settings.map((s) => ({
      ID: s.id,
      Key: s.key,
      Value: s.value,
      CreatedAt: s.createdAt,
      UpdatedAt: s.updatedAt,
    }))
    const settingsSheet = XLSX.utils.json_to_sheet(settingsData)
    settingsSheet['!cols'] = [{ wch: 25 }, { wch: 30 }, { wch: 50 }, { wch: 20 }, { wch: 20 }]
    XLSX.utils.book_append_sheet(workbook, settingsSheet, 'Settings')

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    const dateStr = new Date().toISOString().split('T')[0]

    // Create activity log
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'EXPORT',
        module: 'Backup',
        details: 'Excel backup exported',
      },
    })

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="library_backup_${dateStr}.xlsx"`,
      },
    })
  } catch (error) {
    console.error('Error exporting Excel backup:', error)
    return NextResponse.json({ error: 'Failed to export Excel backup' }, { status: 500 })
  }
}

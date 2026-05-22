import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import * as XLSX from 'xlsx'

// POST /api/backup/import — Import backup (superadmin only)
export async function POST(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (admin.role !== 'superadmin') {
      return NextResponse.json({ error: 'Only superadmin can import backup' }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const fileName = file.name.toLowerCase()
    const buffer = Buffer.from(await file.arrayBuffer())

    let data: {
      shifts?: Record<string, unknown>[]
      admins?: Record<string, unknown>[]
      students?: Record<string, unknown>[]
      payments?: Record<string, unknown>[]
      attendance?: Record<string, unknown>[]
      activityLogs?: Record<string, unknown>[]
      settings?: Record<string, unknown>[]
    } = {}

    if (fileName.endsWith('.json')) {
      // Parse JSON backup
      const json = JSON.parse(buffer.toString('utf-8'))
      if (!json.data) {
        return NextResponse.json({ error: 'Invalid JSON backup format: missing data' }, { status: 400 })
      }
      data = json.data
    } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      // Parse Excel backup
      const workbook = XLSX.read(buffer, { type: 'buffer' })

      const parseSheet = (sheetName: string): Record<string, unknown>[] => {
        const sheet = workbook.Sheets[sheetName]
        if (!sheet) return []
        return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet)
      }

      // Map Excel sheet names to data sections
      const studentsRaw = parseSheet('Students')
      const shiftsRaw = parseSheet('Shifts')
      const paymentsRaw = parseSheet('Payments')
      const attendanceRaw = parseSheet('Attendance')
      const settingsRaw = parseSheet('Settings')

      // Convert Excel column headers back to field names
      const mapKeys = (items: Record<string, unknown>[], keyMap: Record<string, string>): Record<string, unknown>[] => {
        return items.map((item) => {
          const mapped: Record<string, unknown> = {}
          for (const [key, value] of Object.entries(item)) {
            const mappedKey = keyMap[key] || key
            mapped[mappedKey] = value
          }
          return mapped
        })
      }

      data.shifts = mapKeys(shiftsRaw, {
        ID: 'id', ShiftName: 'shiftName', StartTime: 'startTime', EndTime: 'endTime',
        TotalSeats: 'totalSeats', AvailableSeats: 'availableSeats', IsActive: 'isActive',
        CreatedAt: 'createdAt', UpdatedAt: 'updatedAt',
      })

      data.students = mapKeys(studentsRaw, {
        ID: 'id', Name: 'name', Mobile: 'mobile', Email: 'email', SeatNumber: 'seatNumber',
        ShiftID: 'shiftId', JoiningDate: 'joiningDate', PaidMonth: 'paidMonth',
        ExpiryDate: 'expiryDate', Address: 'address', Gender: 'gender',
        ProfilePhoto: 'profilePhoto', AadhaarNumber: 'aadhaarNumber', FeesStatus: 'feesStatus',
        AmountPaid: 'amountPaid', RemainingAmount: 'remainingAmount', TotalFees: 'totalFees',
        Notes: 'notes', IsActive: 'isActive', QRCode: 'qrCode', CreatedAt: 'createdAt', UpdatedAt: 'updatedAt',
      })

      data.payments = mapKeys(paymentsRaw, {
        ID: 'id', StudentID: 'studentId', Amount: 'amount', PaymentDate: 'paymentDate',
        PaymentMonth: 'paymentMonth', PaymentMethod: 'paymentMethod', Status: 'status',
        ReceiptNumber: 'receiptNumber', Remarks: 'remarks', CreatedAt: 'createdAt', UpdatedAt: 'updatedAt',
      })

      data.attendance = mapKeys(attendanceRaw, {
        ID: 'id', StudentID: 'studentId', Date: 'date', CheckIn: 'checkIn',
        CheckOut: 'checkOut', Status: 'status', ShiftID: 'shiftId',
        CreatedAt: 'createdAt', UpdatedAt: 'updatedAt',
      })

      data.settings = mapKeys(settingsRaw, {
        ID: 'id', Key: 'key', Value: 'value', CreatedAt: 'createdAt', UpdatedAt: 'updatedAt',
      })
    } else {
      return NextResponse.json(
        { error: 'Unsupported file format. Use .xlsx, .xls, or .json' },
        { status: 400 }
      )
    }

    // Validate data structure
    if (
      !data.shifts?.length &&
      !data.students?.length &&
      !data.payments?.length &&
      !data.attendance?.length &&
      !data.settings?.length
    ) {
      return NextResponse.json({ error: 'No valid data found in backup file' }, { status: 400 })
    }

    // Delete all data in order (respecting foreign keys)
    await db.activityLog.deleteMany()
    await db.attendance.deleteMany()
    await db.payment.deleteMany()
    await db.student.deleteMany()
    await db.setting.deleteMany()
    // Keep current admin; delete others
    const allAdmins = await db.admin.findMany()
    for (const a of allAdmins) {
      if (a.id !== admin.id) {
        await db.admin.delete({ where: { id: a.id } })
      }
    }

    // Restore in order: shifts → admins → students → payments → attendance → activityLogs → settings
    if (data.shifts && Array.isArray(data.shifts)) {
      for (const shift of data.shifts) {
        await db.shift.upsert({
          where: { id: shift.id as string },
          update: shift as Parameters<typeof db.shift.update>[0]['data'],
          create: shift as Parameters<typeof db.shift.create>[0]['data'],
        })
      }
    }

    if (data.admins && Array.isArray(data.admins)) {
      for (const a of data.admins) {
        if (a.id === admin.id) {
          await db.admin.update({
            where: { id: a.id as string },
            data: {
              name: a.name as string,
              email: a.email as string,
              role: a.role as string,
              phone: a.phone as string | null,
              avatar: a.avatar as string | null,
              isActive: a.isActive as boolean,
            },
          })
        } else {
          await db.admin.upsert({
            where: { id: a.id as string },
            update: a as Parameters<typeof db.admin.update>[0]['data'],
            create: a as Parameters<typeof db.admin.create>[0]['data'],
          })
        }
      }
    }

    if (data.students && Array.isArray(data.students)) {
      for (const student of data.students) {
        await db.student.upsert({
          where: { id: student.id as string },
          update: student as Parameters<typeof db.student.update>[0]['data'],
          create: student as Parameters<typeof db.student.create>[0]['data'],
        })
      }
    }

    if (data.payments && Array.isArray(data.payments)) {
      for (const payment of data.payments) {
        await db.payment.upsert({
          where: { id: payment.id as string },
          update: payment as Parameters<typeof db.payment.update>[0]['data'],
          create: payment as Parameters<typeof db.payment.create>[0]['data'],
        })
      }
    }

    if (data.attendance && Array.isArray(data.attendance)) {
      for (const att of data.attendance) {
        await db.attendance.upsert({
          where: { id: att.id as string },
          update: att as Parameters<typeof db.attendance.update>[0]['data'],
          create: att as Parameters<typeof db.attendance.create>[0]['data'],
        })
      }
    }

    if (data.activityLogs && Array.isArray(data.activityLogs)) {
      for (const log of data.activityLogs) {
        await db.activityLog.upsert({
          where: { id: log.id as string },
          update: log as Parameters<typeof db.activityLog.update>[0]['data'],
          create: log as Parameters<typeof db.activityLog.create>[0]['data'],
        })
      }
    }

    if (data.settings && Array.isArray(data.settings)) {
      for (const setting of data.settings) {
        await db.setting.upsert({
          where: { id: setting.id as string },
          update: setting as Parameters<typeof db.setting.update>[0]['data'],
          create: setting as Parameters<typeof db.setting.create>[0]['data'],
        })
      }
    }

    // Create activity log
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'IMPORT',
        module: 'Backup',
        details: `Backup imported from file: ${file.name}`,
      },
    })

    const counts = {
      admins: await db.admin.count(),
      shifts: await db.shift.count(),
      students: await db.student.count(),
      payments: await db.payment.count(),
      attendance: await db.attendance.count(),
      activityLogs: await db.activityLog.count(),
      settings: await db.setting.count(),
    }

    return NextResponse.json({ message: 'Backup imported successfully', counts })
  } catch (error) {
    console.error('Error importing backup:', error)
    return NextResponse.json({ error: 'Failed to import backup' }, { status: 500 })
  }
}

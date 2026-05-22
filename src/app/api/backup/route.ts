import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/backup — Export JSON backup (superadmin only)
export async function GET(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (admin.role !== 'superadmin') {
      return NextResponse.json({ error: 'Only superadmin can export backup' }, { status: 403 })
    }

    const [admins, shifts, students, payments, attendance, activityLogs, settings] = await Promise.all([
      db.admin.findMany({ select: { id: true, name: true, email: true, role: true, phone: true, avatar: true, isActive: true, lastLogin: true, createdAt: true, updatedAt: true } }),
      db.shift.findMany(),
      db.student.findMany(),
      db.payment.findMany(),
      db.attendance.findMany(),
      db.activityLog.findMany(),
      db.setting.findMany(),
    ])

    // Create activity log
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'EXPORT',
        module: 'Backup',
        details: 'Full JSON backup exported',
      },
    })

    return NextResponse.json({
      version: '1.0',
      exportedAt: new Date().toISOString(),
      exportedBy: admin.name,
      data: { admins, shifts, students, payments, attendance, activityLogs, settings },
      counts: {
        admins: admins.length,
        shifts: shifts.length,
        students: students.length,
        payments: payments.length,
        attendance: attendance.length,
        activityLogs: activityLogs.length,
        settings: settings.length,
      },
    })
  } catch (error) {
    console.error('Error exporting backup:', error)
    return NextResponse.json({ error: 'Failed to export backup' }, { status: 500 })
  }
}

// POST /api/backup — Import JSON backup (superadmin only)
export async function POST(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (admin.role !== 'superadmin') {
      return NextResponse.json({ error: 'Only superadmin can import backup' }, { status: 403 })
    }

    const body = await request.json()
    const { version, data } = body

    if (!version || !data) {
      return NextResponse.json({ error: 'Invalid backup format: missing version or data' }, { status: 400 })
    }

    if (!data.shifts && !data.admins && !data.students && !data.payments && !data.attendance && !data.activityLogs && !data.settings) {
      return NextResponse.json({ error: 'Invalid backup format: no data sections found' }, { status: 400 })
    }

    // Delete all data in order (respecting foreign keys)
    await db.activityLog.deleteMany()
    await db.attendance.deleteMany()
    await db.payment.deleteMany()
    await db.student.deleteMany()
    await db.setting.deleteMany()
    // Keep current admin via upsert; delete others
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
          where: { id: shift.id },
          update: shift,
          create: shift,
        })
      }
    }

    if (data.admins && Array.isArray(data.admins)) {
      for (const a of data.admins) {
        if (a.id === admin.id) {
          // Update current admin but keep their password
          await db.admin.update({
            where: { id: a.id },
            data: {
              name: a.name,
              email: a.email,
              role: a.role,
              phone: a.phone,
              avatar: a.avatar,
              isActive: a.isActive,
            },
          })
        } else {
          await db.admin.upsert({
            where: { id: a.id },
            update: a,
            create: a,
          })
        }
      }
    }

    if (data.students && Array.isArray(data.students)) {
      for (const student of data.students) {
        await db.student.upsert({
          where: { id: student.id },
          update: student,
          create: student,
        })
      }
    }

    if (data.payments && Array.isArray(data.payments)) {
      for (const payment of data.payments) {
        await db.payment.upsert({
          where: { id: payment.id },
          update: payment,
          create: payment,
        })
      }
    }

    if (data.attendance && Array.isArray(data.attendance)) {
      for (const att of data.attendance) {
        await db.attendance.upsert({
          where: { id: att.id },
          update: att,
          create: att,
        })
      }
    }

    if (data.activityLogs && Array.isArray(data.activityLogs)) {
      for (const log of data.activityLogs) {
        await db.activityLog.upsert({
          where: { id: log.id },
          update: log,
          create: log,
        })
      }
    }

    if (data.settings && Array.isArray(data.settings)) {
      for (const setting of data.settings) {
        await db.setting.upsert({
          where: { id: setting.id },
          update: setting,
          create: setting,
        })
      }
    }

    // Create activity log
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'IMPORT',
        module: 'Backup',
        details: 'Full JSON backup imported',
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

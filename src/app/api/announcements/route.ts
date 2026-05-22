import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { sendBulkAnnouncement } from '@/lib/email'
import { sendBulkWhatsAppAnnouncement } from '@/lib/whatsapp'

// GET /api/announcements — Get announcement history
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const notifications = await db.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    return NextResponse.json({ notifications })
  } catch (error) {
    console.error('Error fetching announcements:', error)
    return NextResponse.json(
      { error: 'Failed to fetch announcements' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const {
      channel,
      templateType,
      subject,
      message,
      customMessage,
      holidayName,
      holidayDate,
      holidayDescription,
      studentFilter,
      selectedStudentId,
      studentIds,
      feeFilter,
    } = body

    if (!channel || !templateType) {
      return NextResponse.json(
        { error: 'Channel and template type are required' },
        { status: 400 }
      )
    }

    // Build student query
    const where: any = { isActive: true }

    // Support both frontend field names
    const effectiveFilter = feeFilter || studentFilter
    const effectiveMessage = customMessage || message

    if (studentIds && Array.isArray(studentIds) && studentIds.length > 0) {
      where.id = { in: studentIds }
    } else if (selectedStudentId && studentFilter === 'specific') {
      where.id = selectedStudentId
    }

    if (effectiveFilter && effectiveFilter !== 'all' && effectiveFilter !== 'specific') {
      // Map frontend filter values to database fee status values
      const filterMap: Record<string, string> = {
        unpaid: 'Unpaid',
        partial: 'Partial',
        paid: 'Paid',
        Unpaid: 'Unpaid',
        Partial: 'Partial',
        Paid: 'Paid',
      }
      const dbStatus = filterMap[effectiveFilter]
      if (dbStatus) {
        where.feesStatus = dbStatus
      }
    }

    const students = await db.student.findMany({
      where,
      include: {
        shift: true,
      },
    })

    if (students.length === 0) {
      return NextResponse.json(
        { error: 'No students found matching the criteria' },
        { status: 400 }
      )
    }

    // Create notification record
    const notification = await db.notification.create({
      data: {
        subject: subject || `Announcement - ${templateType}`,
        templateType,
        channel,
        totalRecipients: students.length,
        sentCount: 0,
        failedCount: 0,
        status: 'sending',
      },
    })

    let emailSent = 0
    let emailFailed = 0
    let whatsappSent = 0
    let whatsappFailed = 0

    const options = {
      templateType,
      subject,
      customMessage: effectiveMessage,
      holidayName,
      holidayDate,
      holidayDescription,
    }

    // Send via email
    if (channel === 'email' || channel === 'both') {
      const emailStudents = students.filter((s) => s.email)
      if (emailStudents.length > 0) {
        try {
          const result = await sendBulkAnnouncement(emailStudents, options)
          emailSent = result.sent
          emailFailed = result.failed
        } catch (error) {
          console.error('Bulk email error:', error)
          emailFailed = emailStudents.length
        }
      } else {
        emailFailed = students.length
      }
    }

    // Send via WhatsApp
    if (channel === 'whatsapp' || channel === 'both') {
      const whatsappStudents = students.filter((s) => s.mobile)
      if (whatsappStudents.length > 0) {
        try {
          const result = await sendBulkWhatsAppAnnouncement(whatsappStudents, options)
          whatsappSent = result.sent
          whatsappFailed = result.failed
        } catch (error) {
          console.error('Bulk WhatsApp error:', error)
          whatsappFailed = whatsappStudents.length
        }
      } else {
        whatsappFailed = students.length
      }
    }

    const totalSent = emailSent + whatsappSent
    const totalFailed = emailFailed + whatsappFailed

    // Update notification record
    await db.notification.update({
      where: { id: notification.id },
      data: {
        sentCount: totalSent,
        failedCount: totalFailed,
        status: totalFailed === 0 ? 'completed' : totalSent === 0 ? 'failed' : 'partial',
      },
    })

    return NextResponse.json({
      success: true,
      notificationId: notification.id,
      totalRecipients: students.length,
      sent: totalSent,
      failed: totalFailed,
      emailSent,
      emailFailed,
      whatsappSent,
      whatsappFailed,
    })
  } catch (error: any) {
    console.error('Error sending announcement:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to send announcement' },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import bcrypt from 'bcryptjs'

export async function PUT(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { currentPassword, newPassword } = body

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Current password and new password are required' },
        { status: 400 }
      )
    }

    // Validate new password length
    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters' },
        { status: 400 }
      )
    }

    // Get admin with password
    const adminWithPassword = await db.admin.findUnique({
      where: { id: admin.id },
    })
    if (!adminWithPassword) {
      return NextResponse.json({ error: 'Admin not found' }, { status: 404 })
    }

    // Validate current password
    const isValid = await bcrypt.compare(currentPassword, adminWithPassword.password)
    if (!isValid) {
      return NextResponse.json(
        { error: 'Current password is incorrect' },
        { status: 400 }
      )
    }

    // Hash and update
    const hashedPassword = await bcrypt.hash(newPassword, 12)
    await db.admin.update({
      where: { id: admin.id },
      data: { password: hashedPassword },
    })

    // Create ActivityLog
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'UPDATE',
        module: 'Password',
        details: `Password changed by ${adminWithPassword.name}`,
      },
    })

    return NextResponse.json({ message: 'Password updated successfully' })
  } catch (error) {
    console.error('Password update error:', error)
    return NextResponse.json({ error: 'Failed to update password' }, { status: 500 })
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

export async function PUT(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, email, phone } = body

    // If email changed, check uniqueness
    if (email && email !== admin.email) {
      const existing = await db.admin.findUnique({ where: { email } })
      if (existing) {
        return NextResponse.json(
          { error: 'Email already in use' },
          { status: 409 }
        )
      }
    }

    // Update admin
    const updatedAdmin = await db.admin.update({
      where: { id: admin.id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
        ...(phone !== undefined && { phone }),
      },
    })

    // Create ActivityLog
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'UPDATE',
        module: 'Profile',
        details: `Profile updated by ${updatedAdmin.name}`,
      },
    })

    // Return without password
    const { password: _, ...adminWithoutPassword } = updatedAdmin

    return NextResponse.json({
      message: 'Profile updated successfully',
      admin: adminWithoutPassword,
    })
  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 })
  }
}

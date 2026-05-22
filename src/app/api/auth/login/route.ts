import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { signToken } from '@/lib/auth'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    // Find admin by email
    const admin = await db.admin.findUnique({ where: { email } })
    if (!admin) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    // Compare password
    const isValid = await bcrypt.compare(password, admin.password)
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    // Check if active
    if (!admin.isActive) {
      return NextResponse.json(
        { error: 'Account deactivated' },
        { status: 403 }
      )
    }

    // Update lastLogin
    await db.admin.update({
      where: { id: admin.id },
      data: { lastLogin: new Date() },
    })

    // Create ActivityLog
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'LOGIN',
        module: 'Auth',
        details: `Admin ${admin.name} logged in`,
      },
    })

    // Generate token
    const token = signToken({
      id: admin.id,
      email: admin.email,
      role: admin.role,
    })

    // Return admin without password
    const { password: _, ...adminWithoutPassword } = admin

    return NextResponse.json({
      message: 'Login successful',
      admin: adminWithoutPassword,
      token,
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Failed to login' }, { status: 500 })
  }
}

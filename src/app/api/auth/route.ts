import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { signToken } from '@/lib/auth'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, password, phone, role } = body

    // Validate required fields
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required' },
        { status: 400 }
      )
    }

    // Check email uniqueness
    const existing = await db.admin.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 409 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Create admin
    const admin = await db.admin.create({
      data: {
        name,
        email,
        password: hashedPassword,
        phone: phone || null,
        role: role || 'admin',
      },
    })

    // Create ActivityLog
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'CREATE',
        module: 'Auth',
        details: `Admin account created for ${name}`,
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

    return NextResponse.json(
      {
        message: 'Registration successful',
        admin: adminWithoutPassword,
        token,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json({ error: 'Failed to register' }, { status: 500 })
  }
}

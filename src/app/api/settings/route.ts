import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/settings — Get all settings
export async function GET() {
  try {
    const raw = await db.setting.findMany()
    const settings: Record<string, string> = {}
    for (const s of raw) {
      settings[s.key] = s.value
    }
    return NextResponse.json({ settings, raw })
  } catch (error) {
    console.error('Error fetching settings:', error)
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
  }
}

// POST /api/settings — Update settings (array format, any admin)
export async function POST(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { settings } = body as { settings: { key: string; value: string }[] }

    if (!settings || !Array.isArray(settings)) {
      return NextResponse.json({ error: 'Settings must be an array of { key, value }' }, { status: 400 })
    }

    for (const s of settings) {
      await db.setting.upsert({
        where: { key: s.key },
        update: { value: s.value },
        create: { key: s.key, value: s.value },
      })
    }

    const raw = await db.setting.findMany()
    const settingsMap: Record<string, string> = {}
    for (const s of raw) {
      settingsMap[s.key] = s.value
    }

    return NextResponse.json({ message: 'Settings updated successfully', settings: settingsMap })
  } catch (error) {
    console.error('Error updating settings:', error)
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 })
  }
}

// PUT /api/settings — Update settings (object format, superadmin only)
export async function PUT(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (admin.role !== 'superadmin') {
      return NextResponse.json({ error: 'Only superadmin can update settings' }, { status: 403 })
    }

    const body = await request.json()
    const { settings } = body as { settings: Record<string, string> }

    if (!settings || typeof settings !== 'object') {
      return NextResponse.json({ error: 'Settings must be an object of key-value pairs' }, { status: 400 })
    }

    for (const [key, value] of Object.entries(settings)) {
      await db.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      })
    }

    // Create activity log
    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'UPDATE',
        module: 'Settings',
        details: `Settings updated: ${Object.keys(settings).join(', ')}`,
      },
    })

    const raw = await db.setting.findMany()
    const settingsMap: Record<string, string> = {}
    for (const s of raw) {
      settingsMap[s.key] = s.value
    }

    return NextResponse.json({ message: 'Settings updated successfully', settings: settingsMap })
  } catch (error) {
    console.error('Error updating settings:', error)
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 })
  }
}

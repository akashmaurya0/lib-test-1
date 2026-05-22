import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const settings = await db.setting.findMany({
      where: {
        key: {
          in: ['smtpHost', 'smtpPort', 'smtpSecure', 'smtpUser', 'smtpPass', 'emailFromName', 'emailFromAddress'],
        },
      },
    })

    const getSetting = (key: string) => settings.find((s) => s.key === key)?.value || ''

    const emailSettings = {
      smtpHost: getSetting('smtpHost'),
      smtpPort: getSetting('smtpPort'),
      smtpSecure: getSetting('smtpSecure') === 'true',
      smtpUser: getSetting('smtpUser'),
      smtpPass: getSetting('smtpPass') ? '••••••••' : '',
      emailFromName: getSetting('emailFromName'),
      emailFromAddress: getSetting('emailFromAddress'),
      configured: !!(getSetting('smtpHost') && getSetting('smtpUser') && getSetting('smtpPass')),
    }

    return NextResponse.json(emailSettings)
  } catch (error) {
    console.error('Error fetching email settings:', error)
    return NextResponse.json({ error: 'Failed to fetch email settings' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass, emailFromName, emailFromAddress } = body

    const settingsToSave: { key: string; value: string }[] = [
      { key: 'smtpHost', value: smtpHost || '' },
      { key: 'smtpPort', value: smtpPort || '' },
      { key: 'smtpSecure', value: String(smtpSecure ?? false) },
      { key: 'smtpUser', value: smtpUser || '' },
      { key: 'emailFromName', value: emailFromName || 'Ishika Digital Library' },
      { key: 'emailFromAddress', value: emailFromAddress || '' },
    ]

    // Only update password if it's not the masked value
    if (smtpPass && smtpPass !== '••••••••') {
      settingsToSave.push({ key: 'smtpPass', value: smtpPass })
    }

    for (const setting of settingsToSave) {
      await db.setting.upsert({
        where: { key: setting.key },
        update: { value: setting.value },
        create: { key: setting.key, value: setting.value },
      })
    }

    return NextResponse.json({ message: 'Email settings saved successfully' })
  } catch (error) {
    console.error('Error saving email settings:', error)
    return NextResponse.json({ error: 'Failed to save email settings' }, { status: 500 })
  }
}

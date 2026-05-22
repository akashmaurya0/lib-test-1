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
          in: ['whatsappAccessToken', 'whatsappPhoneNumberId', 'whatsappBusinessAccountId', 'whatsappNumber'],
        },
      },
    })

    const getSetting = (key: string) => settings.find((s) => s.key === key)?.value || ''

    const whatsappSettings = {
      whatsappAccessToken: getSetting('whatsappAccessToken') ? '••••••••' : '',
      whatsappPhoneNumberId: getSetting('whatsappPhoneNumberId'),
      whatsappBusinessAccountId: getSetting('whatsappBusinessAccountId'),
      whatsappNumber: getSetting('whatsappNumber'),
    }

    return NextResponse.json(whatsappSettings)
  } catch (error) {
    console.error('Error fetching WhatsApp settings:', error)
    return NextResponse.json({ error: 'Failed to fetch WhatsApp settings' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { whatsappAccessToken, whatsappPhoneNumberId, whatsappBusinessAccountId, whatsappNumber } = body

    const settingsToSave: { key: string; value: string }[] = [
      { key: 'whatsappPhoneNumberId', value: whatsappPhoneNumberId || '' },
      { key: 'whatsappBusinessAccountId', value: whatsappBusinessAccountId || '' },
      { key: 'whatsappNumber', value: whatsappNumber || '' },
    ]

    // Only update access token if it's not the masked value
    if (whatsappAccessToken && whatsappAccessToken !== '••••••••') {
      settingsToSave.push({ key: 'whatsappAccessToken', value: whatsappAccessToken })
    }

    for (const setting of settingsToSave) {
      await db.setting.upsert({
        where: { key: setting.key },
        update: { value: setting.value },
        create: { key: setting.key, value: setting.value },
      })
    }

    return NextResponse.json({ message: 'WhatsApp settings saved successfully' })
  } catch (error) {
    console.error('Error saving WhatsApp settings:', error)
    return NextResponse.json({ error: 'Failed to save WhatsApp settings' }, { status: 500 })
  }
}

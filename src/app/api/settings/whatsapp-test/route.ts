import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { testWhatsAppConfig } from '@/lib/whatsapp'

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { testPhone } = body

    if (!testPhone) {
      return NextResponse.json({ error: 'Test phone number is required' }, { status: 400 })
    }

    const result = await testWhatsAppConfig(testPhone)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error testing WhatsApp config:', error)
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to test WhatsApp configuration' },
      { status: 500 }
    )
  }
}

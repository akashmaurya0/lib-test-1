import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { testEmailConfig } from '@/lib/email'

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { testEmail } = body

    if (!testEmail) {
      return NextResponse.json({ error: 'Test email address is required' }, { status: 400 })
    }

    const result = await testEmailConfig(testEmail)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error testing email config:', error)
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to test email configuration' },
      { status: 500 }
    )
  }
}

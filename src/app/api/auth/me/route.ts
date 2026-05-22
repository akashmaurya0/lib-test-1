import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    return NextResponse.json({ admin })
  } catch (error) {
    console.error('Get current user error:', error)
    return NextResponse.json({ error: 'Failed to get user' }, { status: 500 })
  }
}

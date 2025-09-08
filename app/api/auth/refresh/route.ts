import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { refresh_token } = body

    if (!refresh_token) {
      return NextResponse.json(
        { success: false, error: 'Refresh token is required' },
        { status: 400 }
      )
    }

    // Forward the request to your backend API
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'https://api.ai-professor.websitetestingbox.com'
    const response = await fetch(`${backendUrl}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token }),
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { success: false, error: data.message || 'Token refresh failed' },
        { status: response.status }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        access_token_expires_in: data.access_token_expires_in,
        refresh_token_expires_in: data.refresh_token_expires_in,
      }
    })

  } catch (error) {
    console.error('Token refresh error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

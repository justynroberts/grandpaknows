import { NextRequest, NextResponse } from 'next/server'
import { validateRequest } from '@/lib/auth'
import { deleteStoredAIKey, isKeyedProvider, listStoredAIProviders, setStoredAIKey } from '@/lib/ai/keys'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** Which providers have a key saved for the signed-in user. The keys are never returned. */
export async function GET() {
  const { user } = await validateRequest()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return NextResponse.json({ providers: await listStoredAIProviders(user.id) })
}

export async function PUT(request: NextRequest) {
  const { user } = await validateRequest()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const provider = body?.provider
  const apiKey = typeof body?.apiKey === 'string' ? body.apiKey.trim() : ''
  if (!isKeyedProvider(provider)) {
    return NextResponse.json({ error: 'Unknown provider' }, { status: 400 })
  }
  if (apiKey.length < 8 || apiKey.length > 500) {
    return NextResponse.json({ error: 'That does not look like an API key' }, { status: 400 })
  }

  await setStoredAIKey(user.id, provider, apiKey)
  return NextResponse.json({ success: true, providers: await listStoredAIProviders(user.id) })
}

export async function DELETE(request: NextRequest) {
  const { user } = await validateRequest()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const provider = request.nextUrl.searchParams.get('provider')
  if (!isKeyedProvider(provider)) {
    return NextResponse.json({ error: 'Unknown provider' }, { status: 400 })
  }

  await deleteStoredAIKey(user.id, provider)
  return NextResponse.json({ success: true, providers: await listStoredAIProviders(user.id) })
}

import { NextRequest, NextResponse } from 'next/server'
import { validateRequest } from '@/lib/auth'
import { resolveAIEndpoint, AIEndpointError } from '@/lib/ai/endpoint'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

interface OllamaModel {
  name: string
  modified_at: string
  size: number
}

interface OllamaTagsResponse {
  models: OllamaModel[]
}

export async function POST(request: NextRequest) {
  const { user } = await validateRequest()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { provider, endpoint } = await request.json()

    if (provider === 'ollama') {
      const ollamaEndpoint = resolveAIEndpoint('ollama', endpoint)

      try {
        const response = await fetch(`${ollamaEndpoint}/api/tags`)

        if (!response.ok) {
          return NextResponse.json(
            { success: false, error: 'Ollama server not responding', models: [] },
            { status: 400 }
          )
        }

        const data: OllamaTagsResponse = await response.json()
        const models = data.models?.map((m) => ({
          name: m.name,
          size: m.size,
          modified: m.modified_at,
        })) || []

        return NextResponse.json({
          success: true,
          models,
        })
      } catch {
        return NextResponse.json(
          { success: false, error: 'Cannot connect to Ollama. Is it running?', models: [] },
          { status: 400 }
        )
      }
    }

    // For other providers, return static model lists
    if (provider === 'anthropic') {
      return NextResponse.json({
        success: true,
        models: [
          { name: 'claude-sonnet-5-5', size: 0 },
          { name: 'claude-opus-5-5', size: 0 },
          { name: 'claude-haiku-5-5', size: 0 },
          { name: 'claude-fable-5-2', size: 0 },
        ],
      })
    }

    if (provider === 'openai') {
      return NextResponse.json({
        success: true,
        models: [
          { name: 'gpt-4o', size: 0 },
          { name: 'gpt-4o-mini', size: 0 },
          { name: 'gpt-4-turbo', size: 0 },
          { name: 'gpt-3.5-turbo', size: 0 },
        ],
      })
    }

    return NextResponse.json(
      { success: false, error: 'Unknown provider', models: [] },
      { status: 400 }
    )
  } catch (error) {
    console.error('Models fetch error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to fetch models', models: [] },
      { status: error instanceof AIEndpointError ? 400 : 500 }
    )
  }
}

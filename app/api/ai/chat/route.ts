import { NextRequest, NextResponse } from 'next/server'
import { validateRequest } from '@/lib/auth'
import { resolveAIEndpoint, AIEndpointError } from '@/lib/ai/endpoint'
import { getStoredAIKey } from '@/lib/ai/keys'
import { checkRateLimit, AI_LIMIT } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

interface AIMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

interface AISettings {
  provider: 'anthropic' | 'ollama' | 'openai'
  apiKey: string
  endpoint: string
  model: string
}

interface RequestBody {
  messages: AIMessage[]
  settings: AISettings
  maxTokens?: number
}

export async function POST(request: NextRequest) {
  const { user } = await validateRequest()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }


  if (!checkRateLimit(`ai:${user.id}`, AI_LIMIT).allowed) {
    return NextResponse.json({ error: 'Too many AI requests. Wait a minute and try again.' }, { status: 429 })
  }

  try {
    const body: RequestBody = await request.json()
    const { messages, settings, maxTokens = 4096 } = body
    const { provider, apiKey: bodyKey, endpoint, model } = settings
    // The key saved on the server wins. A key in the request is only a fallback for
    // browsers that have not yet moved theirs across.
    const apiKey = (await getStoredAIKey(user.id, provider)) || bodyKey

    if (!messages || messages.length === 0) {
      return NextResponse.json({ error: 'No messages provided' }, { status: 400 })
    }

    if (provider === 'anthropic') {
      if (!apiKey) {
        return NextResponse.json({ error: 'API key required' }, { status: 400 })
      }

      // Extract system message if present
      const systemMessage = messages.find((m) => m.role === 'system')?.content
      const chatMessages = messages.filter((m) => m.role !== 'system')

      const response = await fetch(`${resolveAIEndpoint('anthropic', endpoint)}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: model || 'claude-sonnet-5-5',
          max_tokens: maxTokens,
          system: systemMessage,
          messages: chatMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        return NextResponse.json(
          { error: error.error?.message || 'Anthropic API error' },
          { status: response.status }
        )
      }

      const data = await response.json()

      return NextResponse.json({
        content: data.content[0]?.text || '',
        model: data.model,
        usage: {
          inputTokens: data.usage?.input_tokens,
          outputTokens: data.usage?.output_tokens,
        },
      })
    }

    if (provider === 'ollama') {
      const ollamaEndpoint = resolveAIEndpoint('ollama', endpoint)

      // Combine messages into a single prompt for Ollama
      const prompt = messages
        .map((m) => {
          if (m.role === 'system') return `System: ${m.content}`
          if (m.role === 'user') return `User: ${m.content}`
          return `Assistant: ${m.content}`
        })
        .join('\n\n')

      const response = await fetch(`${ollamaEndpoint}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          prompt,
          stream: false,
        }),
      })

      if (!response.ok) {
        return NextResponse.json({ error: 'Ollama API error' }, { status: response.status })
      }

      const data = await response.json()

      return NextResponse.json({
        content: data.response || '',
        model: data.model,
        usage: {
          inputTokens: data.prompt_eval_count,
          outputTokens: data.eval_count,
        },
      })
    }

    if (provider === 'openai') {
      if (!apiKey) {
        return NextResponse.json({ error: 'API key required' }, { status: 400 })
      }

      const response = await fetch(`${resolveAIEndpoint('openai', endpoint)}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model || 'gpt-4o-mini',
          max_tokens: maxTokens,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        return NextResponse.json(
          { error: error.error?.message || 'OpenAI API error' },
          { status: response.status }
        )
      }

      const data = await response.json()

      return NextResponse.json({
        content: data.choices[0]?.message?.content || '',
        model: data.model,
        usage: {
          inputTokens: data.usage?.prompt_tokens,
          outputTokens: data.usage?.completion_tokens,
        },
      })
    }

    return NextResponse.json({ error: 'Unknown provider' }, { status: 400 })
  } catch (error) {
    console.error('AI chat error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'AI request failed' },
      { status: error instanceof AIEndpointError ? 400 : 500 }
    )
  }
}

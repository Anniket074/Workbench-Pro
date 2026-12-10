export interface GeminiPart {
  text?: string
  inlineData?: {
    mimeType: string
    data: string
  }
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite'

export async function listGeminiModels(apiKey: string): Promise<string[]> {
  const key = apiKey.trim()
  if (!key) throw new Error('Enter a Google Gemini API key first.')

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
  )
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(json?.error?.message || `Failed to list models (HTTP ${res.status})`)
  }
  const models: string[] = (json?.models ?? [])
    .filter(
      (m: { supportedGenerationMethods?: string[]; name?: string }) =>
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent') &&
        typeof m.name === 'string',
    )
    .map((m: { name: string }) => m.name.replace(/^models\//, ''))
  return models
}

export async function generateWithGemini(options: {
  apiKey: string
  model?: string
  prompt: string
  imageDataUrl?: string
  systemInstruction?: string
}): Promise<string> {
  const key = options.apiKey.trim()
  if (!key) {
    throw new Error('Missing Google Gemini API key. Paste your key in Settings first.')
  }

  const model = options.model || DEFAULT_GEMINI_MODEL
  const parts: GeminiPart[] = [{ text: options.prompt }]

  if (options.imageDataUrl) {
    const match = options.imageDataUrl.match(/^data:([^;]+);base64,(.+)$/)
    if (match) {
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2],
        },
      })
    }
  }

  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts }],
  }

  if (options.systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: options.systemInstruction }],
    }
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )

  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = json?.error?.message || `Gemini API error (HTTP ${res.status})`
    throw new Error(msg)
  }

  const text =
    json?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? '')
      .join('')
      .trim() ?? ''

  if (!text) {
    throw new Error('Gemini returned an empty response.')
  }
  return text
}

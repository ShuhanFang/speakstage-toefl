const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const maxAudioBytes = 6 * 1024 * 1024

const audioFormats: Record<string, string> = {
  'audio/aac': 'aac',
  'audio/flac': 'flac',
  'audio/m4a': 'm4a',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/ogg': 'ogg',
  'audio/opus': 'opus',
  'audio/wav': 'wav',
  'audio/wave': 'wav',
  'audio/webm': 'webm',
  'audio/x-m4a': 'm4a',
  'audio/x-wav': 'wav',
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const authorization = request.headers.get('Authorization')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!authorization || !supabaseUrl || !supabaseAnonKey) return json({ error: 'Unauthorized' }, 401)

  const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { Authorization: authorization, apikey: supabaseAnonKey },
  })
  if (!authResponse.ok) return json({ error: 'Unauthorized' }, 401)

  const apiKey = Deno.env.get('DASHSCOPE_API_KEY')
  const workspaceId = Deno.env.get('DASHSCOPE_WORKSPACE_ID')
  if (!apiKey || !workspaceId) return json({ error: 'Transcription service is not configured' }, 503)
  if (!/^[a-zA-Z0-9_-]+$/.test(workspaceId)) return json({ error: 'Transcription service is misconfigured' }, 503)

  try {
    const form = await request.formData()
    const file = form.get('file')

    if (!(file instanceof File)) return json({ error: 'Audio file is required' }, 400)
    if (!file.type.startsWith('audio/')) return json({ error: 'Only audio files are accepted' }, 400)
    if (file.size > maxAudioBytes) return json({ error: 'Audio file is too large' }, 413)
    const mimeType = file.type.split(';')[0].toLowerCase()
    const format = audioFormats[mimeType]
    if (!format) return json({ error: 'Unsupported audio format' }, 415)

    const audioBytes = new Uint8Array(await file.arrayBuffer())
    const audioBase64 = bytesToBase64(audioBytes)
    const audioDataUri = `data:${mimeType};base64,${audioBase64}`

    const response = await fetch(`https://${workspaceId}.cn-beijing.maas.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-DashScope-SSE': 'disable',
      },
      body: JSON.stringify({
        model: 'qwen-audio-3.1-asr-flash',
        input: {
          messages: [{
            role: 'user',
            content: [{ type: 'input_audio', input_audio: { data: audioDataUri } }],
          }],
        },
        parameters: { format, language_hints: ['en'] },
      }),
    })

    if (!response.ok) {
      const detail = await response.text()
      console.error('Alibaba Cloud transcription failed', response.status, detail.slice(0, 500))
      return json({ error: 'Transcription request failed' }, 502)
    }

    const result = await response.json() as { output?: { text?: string } }
    const transcript = result.output?.text?.trim()
    if (!transcript) return json({ error: 'No speech was recognized' }, 422)
    return json({ transcript })
  } catch (error) {
    console.error('Unexpected transcription error', error)
    return json({ error: 'Unexpected transcription error' }, 500)
  }
})

function bytesToBase64(bytes: Uint8Array) {
  const chunkSize = 0x8000
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }
  return btoa(binary)
}

function json(body: Record<string, string>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

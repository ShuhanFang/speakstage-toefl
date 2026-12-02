import { createClient } from '@supabase/supabase-js'
import type { AttemptResult, Question } from '../types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const databaseEnabled = Boolean(url && anonKey)
export const supabase = databaseEnabled ? createClient(url!, anonKey!) : null

async function ensureSession() {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  if (data.session) return data.session
  const { data: anonymous, error } = await supabase.auth.signInAnonymously()
  if (error) throw error
  return anonymous.session
}

export async function transcribeRecording(audioBlob: Blob) {
  if (!supabase) throw new Error('服务端转写需要连接 Supabase')
  const session = await ensureSession()
  if (!session) throw new Error('无法创建匿名学习会话')

  const rawType = audioBlob.type.toLowerCase()
  const extension = rawType.startsWith('audio/mp4') ? 'm4a' : rawType.startsWith('audio/mpeg') ? 'mp3' : 'webm'
  const formData = new FormData()
  formData.append('file', audioBlob, `recording.${extension}`)

  const { data, error } = await supabase.functions.invoke<{ transcript?: string }>('transcribe-audio', {
    body: formData,
  })
  if (error) throw error
  const transcript = data?.transcript?.trim()
  if (!transcript) throw new Error('转写服务没有返回识别文本')
  return transcript
}

export async function saveAttempt(
  question: Question,
  result: AttemptResult,
  audioBlob?: Blob,
) {
  if (!supabase) {
    const previous = JSON.parse(localStorage.getItem('speakstage_attempts') ?? '[]')
    previous.push({ questionId: question.id, result, createdAt: new Date().toISOString() })
    localStorage.setItem('speakstage_attempts', JSON.stringify(previous.slice(-50)))
    return { mode: 'local' as const }
  }

  const session = await ensureSession()
  if (!session) throw new Error('无法创建匿名学习会话')

  const { data: attempt, error } = await supabase.from('attempts').insert({
    user_id: session.user.id,
    question_id: question.id,
    question_version: question.version,
    score: result.score,
    accuracy: result.accuracy,
    improvement: result.improvement,
    feedback: result.feedback,
    transcript: result.transcript ?? null,
    duration_seconds: result.durationSeconds,
    evaluation_method: result.evaluationMethod,
    recording_path: null,
    scoring_version: result.evaluationMethod === 'server-transcription' ? 'aliyun-qwen-audio-3.1-asr-flash-v1' : 'browser-speech-v1',
  }).select('id').single()
  if (error) throw error

  let warning = ''
  if (audioBlob && attempt) {
    const rawType = audioBlob.type.toLowerCase()
    const contentType = rawType.startsWith('audio/mp4')
      ? 'audio/mp4'
      : rawType.startsWith('audio/mpeg')
        ? 'audio/mpeg'
        : 'audio/webm'
    const extension = contentType === 'audio/mp4' ? 'm4a' : contentType === 'audio/mpeg' ? 'mp3' : 'webm'
    const recordingPath = `${session.user.id}/${attempt.id}.${extension}`
    const { error: uploadError } = await supabase.storage
      .from('recordings')
      .upload(recordingPath, audioBlob, { contentType })

    if (uploadError) {
      warning = `练习记录已保存，但录音上传失败：${uploadError.message}`
    } else {
      const { error: updateError } = await supabase
        .from('attempts')
        .update({ recording_path: recordingPath })
        .eq('id', attempt.id)
      if (updateError) warning = `录音已上传，但记录关联失败：${updateError.message}`
    }
  }

  return { mode: 'database' as const, warning }
}

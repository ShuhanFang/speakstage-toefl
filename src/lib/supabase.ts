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

  let recordingPath: string | null = null
  if (audioBlob) {
    recordingPath = `${session.user.id}/${crypto.randomUUID()}.webm`
    const { error: uploadError } = await supabase.storage
      .from('recordings')
      .upload(recordingPath, audioBlob, { contentType: audioBlob.type || 'audio/webm' })
    if (uploadError) throw uploadError
  }

  const { error } = await supabase.from('attempts').insert({
    user_id: session.user.id,
    question_id: question.id,
    question_version: question.version,
    score: result.score,
    accuracy: result.accuracy,
    improvement: result.improvement,
    feedback: result.feedback,
    recording_path: recordingPath,
    scoring_version: 'demo-v1',
  })
  if (error) throw error
  return { mode: 'database' as const }
}

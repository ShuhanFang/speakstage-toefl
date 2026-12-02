export type Screen = 'home' | 'library' | 'practice' | 'feedback' | 'summary' | 'stage' | 'report'

export type QuestionSource = 'official_licensed' | 'official_public' | 'simulated'

export type PracticeMode = 'capture' | 'puzzle' | 'repeat'

export interface ListenRepeatSentence {
  id: string
  prompt: string
  focus: string
  durationSeconds: number
  chunks: string[]
  keyOptions: { label: string; value: string; correct: boolean }[]
}

export interface Question {
  id: string
  type: 'listen_repeat' | 'interview'
  source: QuestionSource
  title: string
  prompt: string
  focus: string
  difficulty: '基础' | '标准' | '挑战'
  durationSeconds: number
  version: number
  description?: string
  sentences?: ListenRepeatSentence[]
  officialUrl?: string
  availableForPractice?: boolean
}

export interface AttemptResult {
  score: number | null
  accuracy: number | null
  improvement: number | null
  feedback: string
  missedPhrase?: string
  transcript?: string
  durationSeconds: number
  evaluationMethod: 'speech-recognition' | 'server-transcription' | 'recording-only'
}

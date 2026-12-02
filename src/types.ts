export type Screen = 'home' | 'library' | 'practice' | 'feedback' | 'stage' | 'report'

export type QuestionSource = 'official_licensed' | 'official_public' | 'simulated'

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
}

export interface AttemptResult {
  score: number
  accuracy: number
  improvement: number
  feedback: string
  missedPhrase: string
}

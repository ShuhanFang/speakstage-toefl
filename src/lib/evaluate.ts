import type { AttemptResult, Question } from '../types'

function words(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

function editDistance(expected: string[], actual: string[]) {
  const previous = actual.map((_, index) => index + 1)
  previous.unshift(0)

  for (let row = 1; row <= expected.length; row += 1) {
    const current = [row]
    for (let column = 1; column <= actual.length; column += 1) {
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + (expected[row - 1] === actual[column - 1] ? 0 : 1),
      )
    }
    previous.splice(0, previous.length, ...current)
  }

  return previous[actual.length]
}

function missingWords(expected: string[], actual: string[]) {
  const remaining = [...actual]
  return expected.filter((word) => {
    const index = remaining.indexOf(word)
    if (index === -1) return true
    remaining.splice(index, 1)
    return false
  })
}

export function evaluateAttempt(
  question: Question,
  transcript: string,
  durationSeconds: number,
): AttemptResult {
  const cleanTranscript = transcript.trim()
  if (!cleanTranscript) {
    return {
      score: null,
      accuracy: null,
      improvement: null,
      feedback: '录音会正常保存，但当前浏览器没有返回语音识别文本，因此本次不生成分数。',
      durationSeconds,
      evaluationMethod: 'recording-only',
    }
  }

  const actual = words(cleanTranscript)
  if (question.type === 'interview') {
    return {
      score: null,
      accuracy: null,
      improvement: null,
      feedback: `识别到 ${actual.length} 个英文词。当前版本只记录真实转写与时长，不会用回答长度冒充内容质量分。`,
      transcript: cleanTranscript,
      durationSeconds,
      evaluationMethod: 'speech-recognition',
    }
  }

  const expected = words(question.prompt)
  const distance = editDistance(expected, actual)
  const accuracy = Math.max(0, Math.round((1 - distance / Math.max(expected.length, actual.length, 1)) * 100))
  const missing = missingWords(expected, actual)
  const missedPhrase = missing.slice(0, 6).join(' ')
  const feedback = missing.length
    ? `识别文本与原句的词序匹配度为 ${accuracy}%。下一遍重点补全：${missedPhrase}。`
    : `识别文本覆盖了原句全部关键词，词序匹配度为 ${accuracy}%。`

  return {
    score: accuracy,
    accuracy,
    improvement: null,
    feedback,
    missedPhrase: missedPhrase || undefined,
    transcript: cleanTranscript,
    durationSeconds,
    evaluationMethod: 'speech-recognition',
  }
}

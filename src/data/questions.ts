import type { Question } from '../types'

export const questions: Question[] = [
  {
    id: 'sim-lr-001',
    type: 'listen_repeat',
    source: 'simulated',
    title: '图书馆学习小组',
    prompt: 'The study group will meet after class in the main library.',
    focus: '保留句尾地点信息',
    difficulty: '标准',
    durationSeconds: 12,
    version: 1,
  },
  {
    id: 'sim-lr-002',
    type: 'listen_repeat',
    source: 'simulated',
    title: '课程材料领取',
    prompt: 'You can pick up the course materials from the front desk tomorrow morning.',
    focus: '时间与地点双信息',
    difficulty: '标准',
    durationSeconds: 14,
    version: 1,
  },
  {
    id: 'sim-int-001',
    type: 'interview',
    source: 'simulated',
    title: '学习习惯访谈',
    prompt: 'Do you prefer studying alone or with other people? Please explain why.',
    focus: '观点加具体理由',
    difficulty: '基础',
    durationSeconds: 45,
    version: 1,
  },
]

export const sourceLabels = {
  official_licensed: '官方授权真题',
  official_public: '官方公开样题',
  simulated: '原创仿真题',
} as const

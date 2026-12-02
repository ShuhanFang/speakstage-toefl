import type { Question } from '../types'

export const questions: Question[] = [
  {
    id: 'sim-lr-campus-services',
    type: 'listen_repeat',
    source: 'simulated',
    title: '校园学生服务中心',
    prompt: 'Welcome to the student services center.',
    focus: '从短句到长句保留关键信息',
    difficulty: '标准',
    durationSeconds: 70,
    version: 1,
    description: '一个校园情境，共 7 句话，难度逐句递增。',
    availableForPractice: true,
    sentences: [
      {
        id: 'sim-lr-campus-services-s01',
        prompt: 'Welcome to the student services center.',
        focus: '地点信息',
        durationSeconds: 8,
        chunks: ['Welcome', 'to the student services center'],
        keyOptions: [
          { label: '地点', value: 'student services center', correct: true },
          { label: '目的', value: 'welcome', correct: true },
          { label: '人物', value: 'a professor', correct: false },
          { label: '时间', value: 'tomorrow morning', correct: false },
        ],
      },
      {
        id: 'sim-lr-campus-services-s02',
        prompt: 'The advising office is on the second floor.',
        focus: '设施与楼层',
        durationSeconds: 8,
        chunks: ['The advising office', 'is', 'on the second floor'],
        keyOptions: [
          { label: '设施', value: 'advising office', correct: true },
          { label: '地点', value: 'second floor', correct: true },
          { label: '人物', value: 'new students', correct: false },
          { label: '时间', value: 'this afternoon', correct: false },
        ],
      },
      {
        id: 'sim-lr-campus-services-s03',
        prompt: 'You can collect your campus card at the front desk.',
        focus: '物品与地点',
        durationSeconds: 9,
        chunks: ['You can collect', 'your campus card', 'at the front desk'],
        keyOptions: [
          { label: '物品', value: 'campus card', correct: true },
          { label: '地点', value: 'front desk', correct: true },
          { label: '费用', value: 'five dollars', correct: false },
          { label: '时间', value: 'after class', correct: false },
        ],
      },
      {
        id: 'sim-lr-campus-services-s04',
        prompt: 'Please bring a photo ID when you register for activities.',
        focus: '物品与场景',
        durationSeconds: 9,
        chunks: ['Please bring', 'a photo ID', 'when you register for activities'],
        keyOptions: [
          { label: '物品', value: 'photo ID', correct: true },
          { label: '场景', value: 'register for activities', correct: true },
          { label: '地点', value: 'main library', correct: false },
          { label: '人物', value: 'your adviser', correct: false },
        ],
      },
      {
        id: 'sim-lr-campus-services-s05',
        prompt: 'Academic workshops are offered every Tuesday and Thursday afternoon.',
        focus: '活动与时间',
        durationSeconds: 10,
        chunks: ['Academic workshops', 'are offered', 'every Tuesday and Thursday afternoon'],
        keyOptions: [
          { label: '活动', value: 'academic workshops', correct: true },
          { label: '时间', value: 'Tuesday and Thursday', correct: true },
          { label: '地点', value: 'science building', correct: false },
          { label: '费用', value: 'free for students', correct: false },
        ],
      },
      {
        id: 'sim-lr-campus-services-s06',
        prompt: 'If you need help choosing courses, make an appointment with an adviser online.',
        focus: '条件、动作与方式',
        durationSeconds: 11,
        chunks: ['If you need help choosing courses', 'make an appointment', 'with an adviser online'],
        keyOptions: [
          { label: '动作', value: 'make an appointment', correct: true },
          { label: '方式', value: 'online', correct: true },
          { label: '地点', value: 'front desk', correct: false },
          { label: '时间', value: 'Friday morning', correct: false },
        ],
      },
      {
        id: 'sim-lr-campus-services-s07',
        prompt: 'Before leaving, check the information board for upcoming events and important deadline changes.',
        focus: '动作与并列信息',
        durationSeconds: 12,
        chunks: ['Before leaving', 'check the information board', 'for upcoming events and important deadline changes'],
        keyOptions: [
          { label: '动作', value: 'check the information board', correct: true },
          { label: '信息', value: 'events and deadline changes', correct: true },
          { label: '地点', value: 'advising office', correct: false },
          { label: '人物', value: 'student volunteers', correct: false },
        ],
      },
    ],
  },
  officialSample('ets-public-lr-01', '大学迎新活动', 'Practice Test 1', 'https://www.ets.org/content/dam/ets-india/pdfs/toefl/toefl-ibt-teachers-resources-practice-test-1.pdf#page=35'),
  officialSample('ets-public-lr-02', '大学图书馆借还书', 'Practice Test 2', 'https://www.ets.org/content/dam/ets-india/pdfs/toefl/toefl-ibt-teachers-resources-practice-test-2.pdf#page=35'),
  officialSample('ets-public-lr-04', '自然保护区访客引导', 'Practice Test 4', 'https://www.ets.org/pdfs/toefl/toefl-ibt-teachers-resources-practice-test-4.pdf#page=38'),
  officialSample('ets-public-lr-05', '健身房器械使用', 'Practice Test 5', 'https://www.jp.ets.org/pdfs/toefl/toefl-ibt-teachers-resources-practice-test-5.pdf#page=37'),
  officialSample('ets-public-lr-zoo', '动物园访客引导', 'Full-length Practice Test 1', 'https://www.in.ets.org/content/dam/ets-india/pdfs/toefl/toefl-ibt-full-length-practice-test-1.pdf#page=35'),
]

function officialSample(id: string, title: string, sourceName: string, officialUrl: string): Question {
  return {
    id,
    type: 'listen_repeat',
    source: 'official_public',
    title,
    prompt: '',
    focus: 'ETS 官方公开 Listen and Repeat 练习材料',
    difficulty: '标准',
    durationSeconds: 70,
    version: 1,
    description: `${sourceName} · 7 句话`,
    officialUrl,
    availableForPractice: false,
  }
}

export const sourceLabels = {
  official_licensed: '官方授权真题',
  official_public: '官方公开样题',
  simulated: '原创仿真题',
} as const

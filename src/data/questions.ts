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
  simulatedSet('sim-lr-library-workshop', '图书馆研究工作坊', '在图书馆参加研究技能工作坊，练习地点、时间和步骤信息。', [
    sentence('Today we will introduce the library research workshop.', '活动主题', 8, ['Today', 'we will introduce', 'the library research workshop'], ['活动', 'research workshop'], ['时间', 'today'], ['地点', 'science lab'], ['人物', 'new professors']),
    sentence('The session begins at three o’clock in room two fourteen.', '时间与地点', 8, ['The session begins', 'at three o’clock', 'in room two fourteen'], ['时间', 'three o’clock'], ['地点', 'room 214'], ['日期', 'next Monday'], ['费用', 'ten dollars']),
    sentence('Please bring your laptop and student identification card.', '物品信息', 9, ['Please bring', 'your laptop', 'and student identification card'], ['物品', 'laptop'], ['证件', 'student ID'], ['地点', 'front desk'], ['人物', 'a librarian']),
    sentence('A librarian will demonstrate how to search academic databases.', '人物与动作', 9, ['A librarian', 'will demonstrate', 'how to search academic databases'], ['人物', 'a librarian'], ['内容', 'search databases'], ['时间', 'in the morning'], ['物品', 'a printed book']),
    sentence('After the demonstration, you will practice finding journal articles.', '顺序与任务', 10, ['After the demonstration', 'you will practice', 'finding journal articles'], ['顺序', 'after the demonstration'], ['任务', 'find journal articles'], ['地点', 'computer lab'], ['截止', 'Friday evening']),
    sentence('If you need individual help, reserve a fifteen-minute consultation online.', '条件与方式', 11, ['If you need individual help', 'reserve a fifteen-minute consultation', 'online'], ['动作', 'reserve a consultation'], ['方式', 'online'], ['地点', 'main office'], ['费用', 'fifteen dollars']),
    sentence('Before you leave, complete the short survey so we can improve future workshops.', '动作与目的', 12, ['Before you leave', 'complete the short survey', 'so we can improve future workshops'], ['动作', 'complete the survey'], ['目的', 'improve workshops'], ['人物', 'course instructor'], ['时间', 'before lunch']),
  ]),
  simulatedSet('sim-lr-health-center', '校园健康中心预约', '了解预约、签到和复诊流程，练习条件句与多步骤信息。', [
    sentence('The campus health center is open to all enrolled students.', '地点与对象', 8, ['The campus health center', 'is open to', 'all enrolled students'], ['地点', 'health center'], ['对象', 'enrolled students'], ['时间', 'weekends only'], ['费用', 'twenty dollars']),
    sentence('You can make an appointment by phone or through the student portal.', '预约方式', 8, ['You can make an appointment', 'by phone', 'or through the student portal'], ['动作', 'make an appointment'], ['方式', 'phone or portal'], ['地点', 'front desk'], ['时间', 'after class']),
    sentence('Arrive ten minutes early to complete the check-in form.', '时间与任务', 9, ['Arrive ten minutes early', 'to complete', 'the check-in form'], ['时间', 'ten minutes early'], ['任务', 'check-in form'], ['人物', 'your adviser'], ['物品', 'a textbook']),
    sentence('Bring your student card and a list of any medications you take.', '物品信息', 9, ['Bring your student card', 'and a list', 'of any medications you take'], ['证件', 'student card'], ['信息', 'medication list'], ['地点', 'pharmacy'], ['费用', 'insurance payment']),
    sentence('A nurse will ask about your symptoms before you meet the doctor.', '人物与顺序', 10, ['A nurse will ask', 'about your symptoms', 'before you meet the doctor'], ['人物', 'a nurse'], ['顺序', 'before the doctor'], ['时间', 'next week'], ['动作', 'collect a prescription']),
    sentence('If you cannot attend, cancel at least two hours before the appointment.', '条件与时间', 11, ['If you cannot attend', 'cancel at least two hours', 'before the appointment'], ['动作', 'cancel'], ['时间', 'two hours before'], ['方式', 'by email only'], ['费用', 'a late charge']),
    sentence('After your visit, check the portal for test results and follow-up instructions.', '后续步骤', 12, ['After your visit', 'check the portal', 'for test results and follow-up instructions'], ['动作', 'check the portal'], ['信息', 'results and instructions'], ['地点', 'laboratory'], ['人物', 'reception staff']),
  ]),
  simulatedSet('sim-lr-volunteer-day', '校园志愿者活动', '参加社区志愿活动，练习集合时间、分组任务和安全提醒。', [
    sentence('Thank you for joining the campus volunteer day.', '活动主题', 8, ['Thank you', 'for joining', 'the campus volunteer day'], ['活动', 'volunteer day'], ['态度', 'thank participants'], ['地点', 'sports center'], ['时间', 'Friday night']),
    sentence('All volunteers should meet outside the student union at eight thirty.', '人物、地点与时间', 8, ['All volunteers should meet', 'outside the student union', 'at eight thirty'], ['地点', 'student union'], ['时间', 'eight thirty'], ['物品', 'campus map'], ['费用', 'free breakfast']),
    sentence('Team leaders will provide gloves, name tags, and reusable water bottles.', '人物与物品', 9, ['Team leaders will provide', 'gloves and name tags', 'and reusable water bottles'], ['人物', 'team leaders'], ['物品', 'gloves and bottles'], ['地点', 'parking lot'], ['时间', 'after lunch']),
    sentence('Your group will spend the morning cleaning the riverside walking trail.', '任务与地点', 9, ['Your group will spend the morning', 'cleaning', 'the riverside walking trail'], ['任务', 'clean the trail'], ['地点', 'riverside'], ['人物', 'local teachers'], ['时间', 'all weekend']),
    sentence('At noon, everyone will return to campus for lunch and a short break.', '时间与顺序', 10, ['At noon', 'everyone will return to campus', 'for lunch and a short break'], ['时间', 'at noon'], ['动作', 'return for lunch'], ['地点', 'city hall'], ['任务', 'complete a survey']),
    sentence('If the weather becomes unsafe, the outdoor activities will move to the gym.', '条件与变化', 11, ['If the weather becomes unsafe', 'the outdoor activities', 'will move to the gym'], ['条件', 'unsafe weather'], ['变化', 'move to the gym'], ['时间', 'Sunday afternoon'], ['人物', 'event speakers']),
    sentence('Before leaving, report any injuries to your team leader and return all equipment.', '并列动作', 12, ['Before leaving', 'report any injuries to your team leader', 'and return all equipment'], ['动作', 'report injuries'], ['动作', 'return equipment'], ['地点', 'health center'], ['时间', 'before the event']),
  ]),
  officialSample('ets-public-lr-01', '大学迎新活动', 'Practice Test 1', 'https://www.ets.org/content/dam/ets-india/pdfs/toefl/toefl-ibt-teachers-resources-practice-test-1.pdf#page=35'),
  officialSample('ets-public-lr-02', '大学图书馆借还书', 'Practice Test 2', 'https://www.ets.org/content/dam/ets-india/pdfs/toefl/toefl-ibt-teachers-resources-practice-test-2.pdf#page=35'),
  officialSample('ets-public-lr-04', '自然保护区访客引导', 'Practice Test 4', 'https://www.ets.org/pdfs/toefl/toefl-ibt-teachers-resources-practice-test-4.pdf#page=38'),
  officialSample('ets-public-lr-05', '健身房器械使用', 'Practice Test 5', 'https://www.jp.ets.org/pdfs/toefl/toefl-ibt-teachers-resources-practice-test-5.pdf#page=37'),
  officialSample('ets-public-lr-zoo', '动物园访客引导', 'Full-length Practice Test 1', 'https://www.in.ets.org/content/dam/ets-india/pdfs/toefl/toefl-ibt-full-length-practice-test-1.pdf#page=35'),
]

function simulatedSet(id: string, title: string, description: string, sentences: Question['sentences']): Question {
  return {
    id,
    type: 'listen_repeat',
    source: 'simulated',
    title,
    prompt: sentences?.[0]?.prompt ?? '',
    focus: '从短句到长句保留关键信息',
    difficulty: '标准',
    durationSeconds: 70,
    version: 1,
    description,
    availableForPractice: true,
    sentences,
  }
}

function sentence(
  prompt: string,
  focus: string,
  durationSeconds: number,
  chunks: string[],
  correctOne: [string, string],
  correctTwo: [string, string],
  distractorOne: [string, string],
  distractorTwo: [string, string],
) {
  return {
    id: `sim-${prompt.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`,
    prompt,
    focus,
    durationSeconds,
    chunks,
    keyOptions: [
      { label: correctOne[0], value: correctOne[1], correct: true },
      { label: correctTwo[0], value: correctTwo[1], correct: true },
      { label: distractorOne[0], value: distractorOne[1], correct: false },
      { label: distractorTwo[0], value: distractorTwo[1], correct: false },
    ],
  }
}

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

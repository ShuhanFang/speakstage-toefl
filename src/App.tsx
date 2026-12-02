import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AudioLines,
  BarChart3,
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  CircleUserRound,
  Clock3,
  Flag,
  Headphones,
  Home,
  Layers3,
  Library,
  Mic,
  Play,
  RotateCcw,
  Route,
  ScanText,
  Sparkles,
  Target,
  TrendingUp,
  Volume2,
} from 'lucide-react'
import { questions, sourceLabels } from './data/questions'
import { databaseEnabled, saveAttempt } from './lib/supabase'
import type { AttemptResult, Question, QuestionSource, Screen } from './types'

const demoResult: AttemptResult = {
  score: 84,
  accuracy: 79,
  improvement: 16,
  feedback: '下一遍先记住两个意群：时间 after class，加地点 in the main library。',
  missedPhrase: 'in the main library',
}

function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [selectedQuestion, setSelectedQuestion] = useState<Question>(questions[0])
  const [sourceFilter, setSourceFilter] = useState<QuestionSource | 'all'>('all')
  const [played, setPlayed] = useState(false)
  const [recording, setRecording] = useState(false)
  const [recorded, setRecorded] = useState(false)
  const [audioBlob, setAudioBlob] = useState<Blob>()
  const [retried, setRetried] = useState(false)
  const [saveStatus, setSaveStatus] = useState('')
  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])

  const filteredQuestions = useMemo(
    () => questions.filter((question) => sourceFilter === 'all' || question.source === sourceFilter),
    [sourceFilter],
  )

  useEffect(() => {
    const saved = localStorage.getItem('speakstage_screen') as Screen | null
    if (saved) setScreen(saved)
  }, [])

  function navigate(next: Screen) {
    setScreen(next)
    localStorage.setItem('speakstage_screen', next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openPractice(question: Question) {
    setSelectedQuestion(question)
    setPlayed(false)
    setRecorded(false)
    setRetried(false)
    setSaveStatus('')
    navigate('practice')
  }

  function playPrompt() {
    setPlayed(true)
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(selectedQuestion.prompt)
      utterance.lang = 'en-US'
      utterance.rate = 0.92
      window.speechSynthesis.speak(utterance)
    }
  }

  async function toggleRecording() {
    if (recording) {
      mediaRecorder.current?.stop()
      setRecording(false)
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      chunks.current = []
      const recorder = new MediaRecorder(stream)
      mediaRecorder.current = recorder
      recorder.ondataavailable = (event) => event.data.size && chunks.current.push(event.data)
      recorder.onstop = () => {
        const blob = new Blob(chunks.current, { type: recorder.mimeType || 'audio/webm' })
        setAudioBlob(blob)
        setRecorded(true)
        stream.getTracks().forEach((track) => track.stop())
      }
      recorder.start()
      setRecording(true)
    } catch {
      setSaveStatus('请允许浏览器使用麦克风后重试')
    }
  }

  async function finishAttempt() {
    navigate('feedback')
    setSaveStatus('正在保存训练记录…')
    try {
      const stored = await saveAttempt(selectedQuestion, demoResult, audioBlob)
      setSaveStatus(stored.mode === 'database' ? '已保存到数据库' : '演示模式：已保存在此设备')
    } catch {
      setSaveStatus('保存失败，但本次反馈仍可查看')
    }
  }

  function retry() {
    if (!retried) {
      setRetried(true)
      setSaveStatus('重录完成：句尾信息掌握度提升到 82%')
      return
    }
    navigate('stage')
  }

  return (
    <div className="app-shell">
      <header className="desktop-brand">
        <div className="brand-mark"><AudioLines size={21} /></div>
        <div><strong>SpeakStage</strong><span>托福口语教练</span></div>
      </header>

      <main className="phone-stage">
        <div className="phone-app">
          <div className="mobile-brand"><AudioLines size={18} /><strong>SpeakStage</strong><span className={databaseEnabled ? 'db-on' : ''}>{databaseEnabled ? '数据库已连接' : '演示模式'}</span></div>

          {screen === 'home' && (
            <section className="screen">
              <div className="title-row">
                <div><p className="eyebrow">早上好</p><h1>继续变得更流利</h1></div>
                <button className="icon-button" aria-label="个人资料"><CircleUserRound /></button>
              </div>

              <article className="stage-card">
                <div className="stage-card__top"><div><span>当前阶段 2 / 5</span><h2>准确复述</h2></div><b>第 5 天</b></div>
                <div className="progress"><span style={{ width: '64%' }} /></div>
                <div className="progress-copy"><span>已掌握 4 个能力点</span><span>64%</span></div>
              </article>

              <article className="task-card">
                <div className="card-heading"><h2>今日 15 分钟</h2><span>3 个任务</span></div>
                <div className="focus-row"><div className="focus-icon"><Target /></div><div><strong>减少长句结尾漏词</strong><p>昨天你在 4 个长句中遗漏了地点或时间信息</p></div></div>
                <button className="primary-button" onClick={() => openPractice(questions[0])}><Play />开始今日训练</button>
              </article>

              <button className="insight-row" onClick={() => navigate('report')}>
                <span className="insight-icon"><TrendingUp /></span><span><strong>本周复述准确率</strong><small>从 68% 提升到 79%</small></span><b>+11%</b>
              </button>
            </section>
          )}

          {screen === 'library' && (
            <section className="screen">
              <p className="eyebrow">训练内容</p><h1>题库</h1>
              <div className="source-tabs" role="tablist" aria-label="题目来源">
                {([
                  ['all', '全部'],
                  ['official_licensed', '授权真题'],
                  ['official_public', '公开样题'],
                  ['simulated', '仿真题'],
                ] as const).map(([value, label]) => (
                  <button key={value} className={sourceFilter === value ? 'active' : ''} onClick={() => setSourceFilter(value)}>{label}</button>
                ))}
              </div>
              {filteredQuestions.length ? (
                <div className="question-list">
                  {filteredQuestions.map((question) => (
                    <button className="question-card" key={question.id} onClick={() => openPractice(question)}>
                      <div><span className={`source-badge ${question.source}`}>{sourceLabels[question.source]}</span><span className="difficulty">{question.difficulty}</span></div>
                      <strong>{question.title}</strong><p>{question.focus}</p>
                      <small><Clock3 />约 {question.durationSeconds} 秒</small>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="empty-state"><Bookmark /><h2>尚未导入此类题目</h2><p>只有来源和授权信息完整的内容才会出现在这里。</p></div>
              )}
            </section>
          )}

          {screen === 'practice' && (
            <section className="screen">
              <div className="practice-header"><button className="icon-button" onClick={() => navigate('home')} aria-label="返回"><ChevronLeft /></button><span>任务 1 / 3</span><span className={`source-badge ${selectedQuestion.source}`}>{sourceLabels[selectedQuestion.source]}</span></div>
              <div className="practice-title"><p className="eyebrow">{selectedQuestion.type === 'listen_repeat' ? 'Listen and Repeat' : 'Take an Interview'}</p><h1>听完后准确复述</h1><p>留意：{selectedQuestion.focus}</p></div>
              <article className="audio-card">
                <button className="play-button" onClick={playPrompt} aria-label="播放题目"><Volume2 /></button>
                <div className={`wave ${played ? 'playing' : ''}`} aria-hidden="true">{[10,18,30,22,36,24,32,17,11].map((height, index) => <i key={index} style={{ height }} />)}</div>
                <p>{played ? selectedQuestion.prompt : '点击播放，句子只播放一次'}</p>
                <small><Headphones />建议佩戴耳机</small>
              </article>
              <div className="record-zone">
                <button className={`record-button ${recording ? 'recording' : ''}`} onClick={toggleRecording} aria-label={recording ? '停止录音' : '开始录音'}><Mic /></button>
                <p>{recording ? '正在录音，再次点击停止' : recorded ? '录音完成，可以查看反馈' : '听完后点击录音'}</p>
              </div>
              {saveStatus && <div className="notice" role="status">{saveStatus}</div>}
              {recorded && <button className="primary-button" onClick={finishAttempt}>查看反馈</button>}
            </section>
          )}

          {screen === 'feedback' && (
            <section className="screen">
              <div className="practice-header"><button className="icon-button" onClick={() => navigate('practice')} aria-label="返回"><ChevronLeft /></button><span>本题反馈</span><button className="icon-button" aria-label="收藏"><Bookmark /></button></div>
              <div className="score-ring"><div><strong>{retried ? 91 : 84}</strong><span>本次表现</span></div></div>
              <div className="feedback-title"><h1>{retried ? '这次完整保留了句尾信息' : '比第一次更完整'}</h1><p>{retried ? '重录后提高 7 分' : '内容准确率提高了 16%'}</p></div>
              {saveStatus && <div className={`notice ${retried ? 'success' : ''}`} role="status">{saveStatus}</div>}
              <article className="feedback-card">
                <h2><ScanText />最需要修改的一点</h2>
                <p className="sentence">The study group will meet <mark>after class</mark> <del>in the main library</del>.</p>
                <p>{demoResult.feedback}</p>
              </article>
              <div className="two-actions"><button className="secondary-button" onClick={() => navigate('home')}>稍后复练</button><button className="primary-button" onClick={retry}>{retried ? <><Route />查看阶段进度</> : <><RotateCcw />按建议再说一次</>}</button></div>
              <p className="demo-disclaimer">当前分数用于交互演示，不代表 ETS 官方评分。</p>
            </section>
          )}

          {screen === 'stage' && (
            <section className="screen">
              <p className="eyebrow">你的成长路线</p><h1>阶段 2 · 准确复述</h1><p className="lead">再稳定掌握 2 个能力点，即可进入“流畅回答”。</p>
              <div className="milestones">
                <Milestone done icon={<Check />} title="开口清晰" text="短句清晰度与高频词识别已达标" />
                <Milestone current icon={<AudioLines />} title="准确复述 · 64%" text="当前重点：保留长句结尾信息" />
                <Milestone icon={<Mic />} title="流畅回答" text="3 秒内启动，减少无意义停顿" />
                <Milestone icon={<Layers3 />} title="完整表达" text="观点明确，并用细节支撑回答" />
                <Milestone icon={<Flag />} title="考试稳定" text="连续三次模考达到目标区间" />
              </div>
            </section>
          )}

          {screen === 'report' && (
            <section className="screen">
              <p className="eyebrow">11 月 25 日—12 月 1 日</p><h1>本周进步报告</h1><p className="lead">你稳定掌握了 2 个能力点，训练开始迁移到新题。</p>
              <article className="report-card">
                <h2>真实能力变化</h2>
                <Metric label="长句复述准确率" value="68% → 79%" width="79%" />
                <Metric label="句尾信息保留" value="55% → 73%" width="73%" />
                <Metric label="延迟复测保持率" value="76%" width="76%" />
              </article>
              <article className="next-card"><Sparkles /><div><strong>下周训练重点</strong><p>巩固句尾信息，并开始训练中长句的意群切分。预计 6 天后参加阶段测评。</p></div></article>
              <button className="secondary-button full" onClick={() => navigate('stage')}>查看完整成长路线</button>
            </section>
          )}

          <nav className="bottom-nav" aria-label="主要导航">
            <NavButton active={screen === 'home'} icon={<Home />} label="今日" onClick={() => navigate('home')} />
            <NavButton active={screen === 'library' || screen === 'practice' || screen === 'feedback'} icon={<Library />} label="题库" onClick={() => navigate('library')} />
            <NavButton active={screen === 'stage'} icon={<Route />} label="阶段" onClick={() => navigate('stage')} />
            <NavButton active={screen === 'report'} icon={<BarChart3 />} label="进步" onClick={() => navigate('report')} />
          </nav>
        </div>
      </main>

      <aside className="desktop-note">
        <span>手机优先 · PWA</span>
        <h2>每一次练习，都要留下进步证据。</h2>
        <p>在手机浏览器中完成录音、反馈、复练和阶段晋级。连接数据库后，训练记录可以跨设备同步。</p>
        <div><BookOpen /><span>题库来源明确区分</span></div>
        <div><Target /><span>根据能力掌握度推荐</span></div>
        <div><TrendingUp /><span>用阶段测评证明进步</span></div>
      </aside>
    </div>
  )
}

function NavButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return <button className={active ? 'active' : ''} onClick={onClick}>{icon}<span>{label}</span></button>
}

function Milestone({ done, current, icon, title, text }: { done?: boolean; current?: boolean; icon: React.ReactNode; title: string; text: string }) {
  return <div className={`milestone ${done ? 'done' : ''} ${current ? 'current' : ''}`}><div className="milestone-icon">{icon}</div><div><strong>{title}</strong><p>{text}</p></div></div>
}

function Metric({ label, value, width }: { label: string; value: string; width: string }) {
  return <div className="metric"><div><span>{label}</span><strong>{value}</strong></div><div className="metric-bar"><span style={{ width }} /></div></div>
}

export default App

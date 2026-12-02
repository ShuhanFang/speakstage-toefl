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
import { evaluateAttempt } from './lib/evaluate'
import { databaseEnabled, saveAttempt } from './lib/supabase'
import type { AttemptResult, Question, QuestionSource, Screen } from './types'

interface SpeechRecognizer {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: (() => void) | null
  start: () => void
  stop: () => void
}

interface SpeechRecognitionEvent {
  results: {
    length: number
    [index: number]: {
      length: number
      [index: number]: { transcript: string }
    }
  }
}

type SpeechRecognizerConstructor = new () => SpeechRecognizer

function speechRecognizerConstructor() {
  const speechWindow = window as Window & {
    SpeechRecognition?: SpeechRecognizerConstructor
    webkitSpeechRecognition?: SpeechRecognizerConstructor
  }
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
}

function messageFromError(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) return String(error.message)
  return '未知错误'
}

function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [selectedQuestion, setSelectedQuestion] = useState<Question>(questions[0])
  const [sourceFilter, setSourceFilter] = useState<QuestionSource | 'all'>('all')
  const [played, setPlayed] = useState(false)
  const [recording, setRecording] = useState(false)
  const [recorded, setRecorded] = useState(false)
  const [audioBlob, setAudioBlob] = useState<Blob>()
  const [transcript, setTranscript] = useState('')
  const [durationSeconds, setDurationSeconds] = useState(0)
  const [attemptResult, setAttemptResult] = useState<AttemptResult | null>(null)
  const [saveStatus, setSaveStatus] = useState('')
  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const speechRecognizer = useRef<SpeechRecognizer | null>(null)
  const transcriptRef = useRef('')
  const recordingStartedAt = useRef(0)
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
    setAudioBlob(undefined)
    setTranscript('')
    transcriptRef.current = ''
    setDurationSeconds(0)
    setAttemptResult(null)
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
      speechRecognizer.current?.stop()
      speechRecognizer.current = null
      setDurationSeconds(Math.max(1, (Date.now() - recordingStartedAt.current) / 1000))
      setRecording(false)
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      chunks.current = []
      const recorder = new MediaRecorder(stream)
      mediaRecorder.current = recorder
      recordingStartedAt.current = Date.now()
      recorder.ondataavailable = (event) => event.data.size && chunks.current.push(event.data)
      recorder.onstop = () => {
        const blob = new Blob(chunks.current, { type: recorder.mimeType || 'audio/webm' })
        setAudioBlob(blob)
        setRecorded(true)
        stream.getTracks().forEach((track) => track.stop())
      }

      const Recognizer = speechRecognizerConstructor()
      if (Recognizer) {
        try {
          const recognizer = new Recognizer()
          recognizer.lang = 'en-US'
          recognizer.continuous = true
          recognizer.interimResults = true
          recognizer.onresult = (event) => {
            let nextTranscript = ''
            for (let index = 0; index < event.results.length; index += 1) {
              nextTranscript += `${event.results[index][0]?.transcript ?? ''} `
            }
            transcriptRef.current = nextTranscript.trim()
            setTranscript(transcriptRef.current)
          }
          recognizer.onerror = () => {
            setSaveStatus('录音继续进行，但当前浏览器没有返回语音识别文本；本次将只保存录音。')
          }
          recognizer.start()
          speechRecognizer.current = recognizer
        } catch {
          setSaveStatus('录音继续进行，但当前浏览器不支持同步语音转写；本次将只保存录音。')
        }
      } else {
        setSaveStatus('录音继续进行，但当前浏览器不支持同步语音转写；本次将只保存录音。')
      }
      recorder.start()
      setRecording(true)
    } catch {
      setSaveStatus('请允许浏览器使用麦克风后重试')
    }
  }

  async function finishAttempt() {
    const result = evaluateAttempt(selectedQuestion, transcriptRef.current || transcript, durationSeconds)
    setAttemptResult(result)
    navigate('feedback')
    setSaveStatus('正在保存训练记录…')
    try {
      const stored = await saveAttempt(selectedQuestion, result, audioBlob)
      setSaveStatus(stored.mode === 'database'
        ? stored.warning || '练习记录和录音已保存到数据库'
        : '已保存在此设备')
    } catch (error) {
      setSaveStatus(`保存失败：${messageFromError(error)}`)
    }
  }

  function retry() {
    openPractice(selectedQuestion)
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
                <span className="insight-icon"><TrendingUp /></span><span><strong>真实进步趋势</strong><small>完成 3 次练习后生成</small></span><b>待积累</b>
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
              {transcript && <div className="transcript-preview"><strong>实时识别</strong><p>{transcript}</p></div>}
              {saveStatus && <div className="notice" role="status">{saveStatus}</div>}
              {recorded && <button className="primary-button" onClick={finishAttempt}>查看反馈</button>}
            </section>
          )}

          {screen === 'feedback' && (
            <section className="screen">
              <div className="practice-header"><button className="icon-button" onClick={() => navigate('practice')} aria-label="返回"><ChevronLeft /></button><span>本题反馈</span><button className="icon-button" aria-label="收藏"><Bookmark /></button></div>
              <div
                className={`score-ring ${attemptResult?.score == null ? 'unscored' : ''}`}
                style={attemptResult?.score == null ? undefined : { background: `conic-gradient(#17633a 0 ${attemptResult.score}%, #e4e9e5 ${attemptResult.score}% 100%)` }}
              ><div><strong>{attemptResult?.score ?? '—'}</strong><span>{attemptResult?.score == null ? '未生成分数' : '文本匹配度'}</span></div></div>
              <div className="feedback-title"><h1>{attemptResult?.score == null ? '本次回答已记录' : '基于实际识别文本的反馈'}</h1><p>录音时长 {Math.round(attemptResult?.durationSeconds ?? durationSeconds)} 秒</p></div>
              {saveStatus && <div className={`notice ${saveStatus.includes('已保存') ? 'success' : ''}`} role="status">{saveStatus}</div>}
              <article className="feedback-card">
                <h2><ScanText />真实识别结果</h2>
                <p className="sentence">{attemptResult?.transcript || '当前浏览器没有提供语音识别文本，录音仍会单独保存。'}</p>
                <p>{attemptResult?.feedback || '正在生成反馈…'}</p>
              </article>
              <div className="two-actions"><button className="secondary-button" onClick={() => navigate('home')}>返回首页</button><button className="primary-button" onClick={retry}><RotateCcw />按建议再说一次</button></div>
              <p className="demo-disclaimer">反馈来自本次语音识别文本与可解释规则，不代表 ETS 官方评分。</p>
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
              <p className="eyebrow">基于真实练习记录</p><h1>进步报告</h1><p className="lead">完成至少 3 次练习后，这里会比较同类题目的真实识别结果，不再展示示例增长数字。</p>
              <div className="empty-state"><TrendingUp /><h2>正在积累你的基线</h2><p>每次练习会保存录音、识别文本、时长和可解释的匹配度。数据足够后再生成趋势。</p></div>
              <article className="next-card"><Sparkles /><div><strong>现在可以做什么</strong><p>连续完成 3 道“听完复述”题，系统就能开始比较同一能力点的变化。</p></div></article>
              <button className="secondary-button full" onClick={() => navigate('library')}>去题库练习</button>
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

export default App

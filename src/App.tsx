import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AudioLines, BarChart3, Blocks, BookOpen, Bookmark, ChevronLeft,
  CircleUserRound, Clock3, ExternalLink, Eye, EyeOff, Flag, Headphones, Home, Layers3,
  Library, Mic, Play, RotateCcw, Route, ScanSearch, ScanText, Sparkles,
  Target, TrendingUp, Trophy, Volume2,
} from 'lucide-react'
import { questions, sourceLabels } from './data/questions'
import { evaluateAttempt } from './lib/evaluate'
import { databaseEnabled, saveAttempt, transcribeRecording } from './lib/supabase'
import type { AttemptResult, ListenRepeatSentence, PracticeMode, Question, QuestionSource, Screen } from './types'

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
    [index: number]: { length: number; [index: number]: { transcript: string } }
  }
}

type SpeechRecognizerConstructor = new () => SpeechRecognizer
const dailySet = questions.find((question) => question.availableForPractice) ?? questions[0]

function speechRecognizerConstructor() {
  const speechWindow = window as Window & { SpeechRecognition?: SpeechRecognizerConstructor; webkitSpeechRecognition?: SpeechRecognizerConstructor }
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
}

function messageFromError(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) return String(error.message)
  return '未知错误'
}

function sentenceAsQuestion(set: Question, sentence: ListenRepeatSentence, index: number): Question {
  return { ...set, id: sentence.id, title: `${set.title} · 第 ${index + 1} 句`, prompt: sentence.prompt, focus: sentence.focus, durationSeconds: sentence.durationSeconds, sentences: undefined }
}

function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [selectedSet, setSelectedSet] = useState<Question>(dailySet)
  const [sourceFilter, setSourceFilter] = useState<QuestionSource | 'all'>('all')
  const [sentenceIndex, setSentenceIndex] = useState(0)
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('capture')
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [puzzleAnswer, setPuzzleAnswer] = useState<string[]>([])
  const [played, setPlayed] = useState(false)
  const [showPrompt, setShowPrompt] = useState(false)
  const [recording, setRecording] = useState(false)
  const [recorded, setRecorded] = useState(false)
  const [audioBlob, setAudioBlob] = useState<Blob>()
  const [transcript, setTranscript] = useState('')
  const [durationSeconds, setDurationSeconds] = useState(0)
  const [transcribing, setTranscribing] = useState(false)
  const [attemptResult, setAttemptResult] = useState<AttemptResult | null>(null)
  const [saveStatus, setSaveStatus] = useState('')
  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const speechRecognizer = useRef<SpeechRecognizer | null>(null)
  const transcriptRef = useRef('')
  const recordingStartedAt = useRef(0)
  const chunks = useRef<Blob[]>([])

  const filteredQuestions = useMemo(() => questions.filter((question) => sourceFilter === 'all' || question.source === sourceFilter), [sourceFilter])
  const sentences = selectedSet.sentences ?? []
  const currentSentence = sentences[Math.min(sentenceIndex, Math.max(sentences.length - 1, 0))]
  const completedSentences = Math.min(sentenceIndex, dailySet.sentences?.length ?? 7)

  useEffect(() => {
    const savedScreen = localStorage.getItem('speakstage_screen') as Screen | null
    const savedSentence = Number(localStorage.getItem('speakstage_daily_sentence') ?? 0)
    if (savedScreen && ['home', 'library', 'stage', 'report'].includes(savedScreen)) setScreen(savedScreen)
    if (Number.isInteger(savedSentence) && savedSentence >= 0) setSentenceIndex(Math.min(savedSentence, dailySet.sentences?.length ?? 0))
  }, [])

  function navigate(next: Screen) {
    setScreen(next)
    localStorage.setItem('speakstage_screen', next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetSentence(mode: PracticeMode = 'capture') {
    setPracticeMode(mode)
    setSelectedKeys([])
    setPuzzleAnswer([])
    setPlayed(false)
    setShowPrompt(false)
    setRecorded(false)
    setAudioBlob(undefined)
    setTranscript('')
    transcriptRef.current = ''
    setDurationSeconds(0)
    setTranscribing(false)
    setAttemptResult(null)
    setSaveStatus('')
  }

  function openPractice(question: Question, startAt = 0) {
    if (!question.sentences?.length) return
    setSelectedSet(question)
    setSentenceIndex(startAt)
    resetSentence()
    navigate('practice')
  }

  function continueDailyPractice() {
    if (sentenceIndex >= (dailySet.sentences?.length ?? 0)) {
      setSelectedSet(dailySet)
      navigate('summary')
      return
    }
    openPractice(dailySet, sentenceIndex)
  }

  function playPrompt() {
    if (!currentSentence) return
    setPlayed(true)
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(currentSentence.prompt)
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
        setAudioBlob(new Blob(chunks.current, { type: recorder.mimeType || 'audio/webm' }))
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
            for (let index = 0; index < event.results.length; index += 1) nextTranscript += `${event.results[index][0]?.transcript ?? ''} `
            transcriptRef.current = nextTranscript.trim()
            setTranscript(transcriptRef.current)
          }
          recognizer.onerror = () => setSaveStatus('录音继续进行；停止后将尝试服务器转写。')
          recognizer.start()
          speechRecognizer.current = recognizer
        } catch {
          setSaveStatus('当前浏览器不支持同步转写；停止后将使用服务器转写。')
        }
      } else {
        setSaveStatus('当前浏览器不支持同步转写；停止后将使用服务器转写。')
      }
      recorder.start()
      setRecording(true)
    } catch {
      setSaveStatus('请允许浏览器使用麦克风后重试')
    }
  }

  function checkPuzzle() {
    if (!currentSentence) return
    if (puzzleAnswer.join(' ') !== currentSentence.chunks.join(' ')) {
      setSaveStatus('语序还不正确。提示：先找主干，再补充时间、地点或条件。')
      return
    }
    setSaveStatus('')
    setPracticeMode('repeat')
    setPlayed(false)
    setShowPrompt(false)
  }

  function checkCapture() {
    if (!currentSentence) return
    const correct = currentSentence.keyOptions.filter((option) => option.correct).map((option) => `${option.label}:${option.value}`)
    if (selectedKeys.length !== correct.length || !correct.every((value) => selectedKeys.includes(value))) {
      setSaveStatus('还有一个关键信息不准确。重新听一次，再检查你的选择。')
      return
    }
    setSaveStatus('')
    setPracticeMode('puzzle')
  }

  async function finishAttempt() {
    if (!currentSentence || transcribing) return
    setTranscribing(true)
    const question = sentenceAsQuestion(selectedSet, currentSentence, sentenceIndex)
    let finalTranscript = transcriptRef.current || transcript
    let usedServerTranscription = false
    let transcriptionWarning = ''

    if (!finalTranscript && audioBlob && databaseEnabled) {
      setSaveStatus('正在进行服务器语音转写…')
      try {
        finalTranscript = await transcribeRecording(audioBlob)
        transcriptRef.current = finalTranscript
        setTranscript(finalTranscript)
        usedServerTranscription = true
      } catch {
        transcriptionWarning = '服务器转写暂不可用，本次已保留录音。'
      }
    }

    const evaluated = evaluateAttempt(question, finalTranscript, durationSeconds)
    const result = usedServerTranscription ? { ...evaluated, evaluationMethod: 'server-transcription' as const } : evaluated
    setAttemptResult(result)
    navigate('feedback')
    setSaveStatus(transcriptionWarning || '正在保存本句训练记录…')
    try {
      const stored = await saveAttempt(question, result, audioBlob)
      const savedMessage = stored.mode === 'database' ? stored.warning || '本句练习记录和录音已保存到数据库' : '本句记录已保存在此设备'
      setSaveStatus(transcriptionWarning ? `${transcriptionWarning} ${savedMessage}` : savedMessage)
    } catch (error) {
      setSaveStatus(`保存失败：${messageFromError(error)}`)
    } finally {
      setTranscribing(false)
    }
  }

  function retrySentence() {
    resetSentence()
    navigate('practice')
  }

  function nextSentence() {
    const next = sentenceIndex + 1
    setSentenceIndex(next)
    if (selectedSet.id === dailySet.id) localStorage.setItem('speakstage_daily_sentence', String(next))
    if (next >= sentences.length) {
      navigate('summary')
      return
    }
    resetSentence()
    navigate('practice')
  }

  function restartDailySet() {
    localStorage.setItem('speakstage_daily_sentence', '0')
    openPractice(dailySet, 0)
  }

  const activeNav = screen === 'library' ? 'library' : screen === 'stage' ? 'stage' : screen === 'report' ? 'report' : 'home'

  return (
    <div className="app-shell">
      <header className="desktop-brand"><div className="brand-mark"><AudioLines size={21} /></div><div><strong>SpeakStage</strong><span>托福口语教练</span></div></header>
      <main className="phone-stage">
        <div className="phone-app">
          <div className="mobile-brand"><AudioLines size={18} /><strong>SpeakStage</strong><span className={databaseEnabled ? 'db-on' : ''}>{databaseEnabled ? '数据库已连接' : '演示模式'}</span></div>

          {screen === 'home' && (
            <section className="screen">
              <div className="title-row"><div><p className="eyebrow">今日训练</p><h1>完成一组 Listen and Repeat</h1></div><button className="icon-button" aria-label="个人资料"><CircleUserRound /></button></div>
              <article className="stage-card"><div className="stage-card__top"><div><span>当前阶段 1 / 5</span><h2>准确复述</h2></div><b>{completedSentences} / 7 句</b></div><div className="progress"><span style={{ width: `${completedSentences / 7 * 100}%` }} /></div><div className="progress-copy"><span>完成整组后生成训练总结</span><span>{Math.round(completedSentences / 7 * 100)}%</span></div></article>
              <article className="task-card"><div className="card-heading"><h2>校园学生服务中心</h2><span>原创仿真题</span></div><p className="task-description">一个校园情境，共 7 句话，难度逐句递增。</p><SentenceProgress count={completedSentences} total={7} /><div className="training-steps"><span><ScanSearch />信息捕手</span><span><Blocks />句子拼图</span><span><Mic />精准复述</span></div><button className="primary-button" onClick={continueDailyPractice}><Play />{completedSentences === 0 ? '开始第 1 句' : completedSentences >= 7 ? '查看整组总结' : `继续第 ${completedSentences + 1} 句`}</button></article>
              <button className="insight-row" onClick={() => navigate('report')}><span className="insight-icon"><TrendingUp /></span><span><strong>真实进步趋势</strong><small>按“组 → 句 → 训练环节”记录</small></span><b>{completedSentences}/7</b></button>
            </section>
          )}

          {screen === 'library' && (
            <section className="screen">
              <p className="eyebrow">训练内容</p><h1>题库</h1><p className="lead">官方公开材料和原创仿真题分开标注。完整可练内容只使用已授权或原创题目。</p>
              <div className="source-tabs" role="tablist" aria-label="题目来源">{([['all', '全部'], ['official_licensed', '授权真题'], ['official_public', '官方公开'], ['simulated', '仿真题']] as const).map(([value, label]) => <button key={value} className={sourceFilter === value ? 'active' : ''} onClick={() => setSourceFilter(value)}>{label}</button>)}</div>
              <div className="format-note"><AudioLines /><div><strong>当前 Listen and Repeat 结构</strong><p>一个情境连续 7 句话，每句话限时约 8–12 秒。</p></div></div>
              <div className="question-list">{filteredQuestions.map((question) => question.availableForPractice ? (
                <button className="question-card" key={question.id} onClick={() => openPractice(question)}><div><span className={`source-badge ${question.source}`}>{sourceLabels[question.source]}</span><span className="difficulty">{question.difficulty}</span></div><strong>{question.title}</strong><p>{question.description}</p><small><Clock3 />{question.sentences?.length ?? 0} 句话 · 约 8 分钟</small></button>
              ) : (
                <article className="question-card official-card" key={question.id}><div><span className={`source-badge ${question.source}`}>{sourceLabels[question.source]}</span><span className="difficulty">ETS</span></div><strong>{question.title}</strong><p>{question.description}</p><a href={question.officialUrl} target="_blank" rel="noreferrer">查看 ETS 官方材料 <ExternalLink /></a></article>
              ))}</div>
            </section>
          )}

          {screen === 'practice' && currentSentence && (
            <section className="screen">
              <div className="practice-header"><button className="icon-button" onClick={() => navigate('home')} aria-label="返回今日"><ChevronLeft /></button><span>Listen and Repeat · 句 {sentenceIndex + 1} / {sentences.length}</span><span className={`source-badge ${selectedSet.source}`}>{sourceLabels[selectedSet.source]}</span></div>
              <SentenceProgress count={sentenceIndex} total={sentences.length} />
              <ModeProgress mode={practiceMode} />
              {practiceMode === 'capture' && <><div className="practice-title"><p className="eyebrow">先理解</p><h1>听到了哪些关键信息？</h1><p>先听懂，再组织和复述。</p></div><AudioPrompt played={played} prompt={currentSentence.prompt} onPlay={playPrompt} /><div className="key-grid">{currentSentence.keyOptions.map((option) => { const value = `${option.label}:${option.value}`; return <button key={value} className={selectedKeys.includes(value) ? 'selected' : ''} onClick={() => setSelectedKeys((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value])}><small>{option.label}</small>{option.value}</button> })}</div>{saveStatus && <div className="notice" role="status">{saveStatus}</div>}<button className="primary-button" disabled={selectedKeys.length < 2} onClick={checkCapture}>进入句子拼图</button></>}
              {practiceMode === 'puzzle' && <><div className="practice-title"><p className="eyebrow">再组织</p><h1>按英语语序拼出句子</h1><p>先找主干，再补充时间、地点或条件。</p></div><div className="puzzle-section"><strong>你的句子</strong><div className="answer-bank">{puzzleAnswer.length ? puzzleAnswer.map((chunk, index) => <button key={`${chunk}-${index}`} onClick={() => setPuzzleAnswer((current) => current.filter((_, itemIndex) => itemIndex !== index))}>{chunk}</button>) : <span>点击下方语块…</span>}</div></div><div className="puzzle-section"><strong>语块</strong><div className="word-bank">{[...currentSentence.chunks].reverse().map((chunk) => <button key={chunk} disabled={puzzleAnswer.includes(chunk)} onClick={() => setPuzzleAnswer((current) => [...current, chunk])}>{chunk}</button>)}</div></div>{saveStatus && <div className="notice" role="status">{saveStatus}</div>}<button className="primary-button" disabled={puzzleAnswer.length !== currentSentence.chunks.length} onClick={checkPuzzle}>进入精准复述</button></>}
              {practiceMode === 'repeat' && <><div className="practice-title"><p className="eyebrow">最后输出</p><h1>脱离文字，完整复述</h1><p>按考试节奏只说一次，限时 {currentSentence.durationSeconds} 秒。</p></div><AudioPrompt played={played} prompt={currentSentence.prompt} canReveal showPrompt={showPrompt} onTogglePrompt={() => setShowPrompt((visible) => !visible)} onPlay={playPrompt} /><div className="record-zone"><button className={`record-button ${recording ? 'recording' : ''}`} onClick={toggleRecording} aria-label={recording ? '停止录音' : '开始录音'}><Mic /></button><p>{recording ? '正在录音，再次点击停止' : recorded ? '录音完成，可以查看本句反馈' : '听完后点击录音'}</p></div>{transcript && <div className="transcript-preview"><strong>实时识别</strong><p>{transcript}</p></div>}{saveStatus && <div className="notice" role="status">{saveStatus}</div>}{recorded && <button className="primary-button" disabled={transcribing} onClick={finishAttempt}>{transcribing ? '正在识别录音…' : '查看本句反馈'}</button>}</>}
            </section>
          )}

          {screen === 'feedback' && currentSentence && (
            <section className="screen"><div className="practice-header"><button className="icon-button" onClick={() => navigate('practice')} aria-label="返回"><ChevronLeft /></button><span>第 {sentenceIndex + 1} 句反馈</span><button className="icon-button" aria-label="收藏"><Bookmark /></button></div><SentenceProgress count={sentenceIndex + 1} total={sentences.length} /><div className={`score-ring ${attemptResult?.score == null ? 'unscored' : ''}`} style={attemptResult?.score == null ? undefined : { background: `conic-gradient(#17633a 0 ${attemptResult.score}%, #e4e9e5 ${attemptResult.score}% 100%)` }}><div><strong>{attemptResult?.score ?? '—'}</strong><span>{attemptResult?.score == null ? '未生成分数' : '文本匹配度'}</span></div></div><div className="feedback-title"><h1>本句话训练完成</h1><p>对照原句和复述，马上明确下一遍怎么改</p></div>{saveStatus && <div className={`notice ${saveStatus.includes('已保存') ? 'success' : ''}`} role="status">{saveStatus}</div>}<FeedbackComparison sentence={currentSentence} result={attemptResult} /><div className="remaining-note"><strong>{sentenceIndex === sentences.length - 1 ? '本组最后一句已完成' : `本组还剩 ${sentences.length - sentenceIndex - 1} 句`}</strong><p>后面的句子会逐步变长，限时从 8 秒增加到 12 秒。</p></div><div className="two-actions"><button className="secondary-button" onClick={retrySentence}><RotateCcw />再练本句</button><button className="primary-button" onClick={nextSentence}>{sentenceIndex === sentences.length - 1 ? '查看整组总结' : `下一句 ${sentenceIndex + 2} / ${sentences.length}`}</button></div><button className="quiet-button" onClick={() => navigate('home')}>结束训练，稍后继续</button><p className="demo-disclaimer">反馈来自本次语音识别文本与可解释规则，不代表 ETS 官方评分。</p></section>
          )}

          {screen === 'summary' && <section className="screen summary-screen"><div className="summary-icon"><Trophy /></div><p className="eyebrow">Listen and Repeat 完成</p><h1>7 句话全部完成</h1><p className="lead">三种玩法服务于每一句，整组完成后才计为一次 Listen and Repeat 任务。</p><article className="feedback-card summary-card"><div><span>完成内容</span><strong>1 个情境 · 7 句话</strong></div><div><span>训练环节</span><strong>听辨 · 语序 · 精准复述</strong></div><div><span>下一步</span><strong>继续练习 10–12 秒长句</strong></div></article><button className="primary-button" onClick={() => navigate('home')}>完成今日任务</button><button className="secondary-button full" onClick={restartDailySet}>重新练习本组</button></section>}

          {screen === 'stage' && <section className="screen"><p className="eyebrow">你的成长路线</p><h1>阶段 1 · 准确复述</h1><p className="lead">当前只确定阶段 1 的训练组合；后续阶段根据你的要求逐步补充。</p><div className="milestones"><Milestone current icon={<AudioLines />} title="阶段 1 · 准确复述" text="目标：听懂关键信息、还原语序并完整复述。当前组合：信息捕手 + 句子拼图 + 精准复述。" /><Milestone icon={<Target />} title="阶段 2 · 流畅启动" text="目标：听到任务后快速开口，减少无意义停顿。训练组合待确认。" /><Milestone icon={<Layers3 />} title="阶段 3 · 信息组织" text="目标：形成清晰的观点、理由和例子结构。训练组合待确认。" /><Milestone icon={<Mic />} title="阶段 4 · 完整表达" text="目标：在限定时间内持续、连贯并使用具体细节。训练组合待确认。" /><Milestone icon={<Flag />} title="阶段 5 · 考试稳定" text="目标：在完整口语任务中稳定达到目标表现。训练组合待确认。" /></div></section>}

          {screen === 'report' && <section className="screen"><p className="eyebrow">基于真实练习记录</p><h1>进步报告</h1><p className="lead">数据按“组 → 句 → 训练环节”记录，既看整组完成情况，也定位具体失误。</p><div className="empty-state"><TrendingUp /><h2>正在积累你的基线</h2><p>完成至少 3 组 Listen and Repeat 后，再比较短句、长句和复练效果。</p></div><article className="next-card"><Sparkles /><div><strong>现在可以做什么</strong><p>先完成今天的 7 句话，建立第一组真实训练记录。</p></div></article><button className="secondary-button full" onClick={continueDailyPractice}>继续今日训练</button></section>}

          <nav className="bottom-nav" aria-label="主要导航"><NavButton active={activeNav === 'home'} icon={<Home />} label="今日" onClick={() => navigate('home')} /><NavButton active={activeNav === 'library'} icon={<Library />} label="题库" onClick={() => navigate('library')} /><NavButton active={activeNav === 'stage'} icon={<Route />} label="阶段" onClick={() => navigate('stage')} /><NavButton active={activeNav === 'report'} icon={<BarChart3 />} label="进步" onClick={() => navigate('report')} /></nav>
        </div>
      </main>
      <aside className="desktop-note"><span>手机优先 · PWA</span><h2>每一句练扎实，再完成整组挑战。</h2><p>一个 Listen and Repeat 情境包含七句话。每句话先听懂、再组织、最后准确复述。</p><div><BookOpen /><span>官方公开材料与原创题分开标注</span></div><div><Target /><span>逐句递增长度与复杂度</span></div><div><TrendingUp /><span>用真实记录证明进步</span></div></aside>
    </div>
  )
}

function SentenceProgress({ count, total }: { count: number; total: number }) {
  return <div className="sentence-progress" aria-label={`已完成 ${count} / ${total} 句`}>{Array.from({ length: total }, (_, index) => <span key={index} className={index < count ? 'done' : ''} />)}</div>
}

function FeedbackComparison({ sentence, result }: { sentence: ListenRepeatSentence; result: AttemptResult | null }) {
  const advice = getFeedbackAdvice(sentence, result)
  return <div className="feedback-comparison">
    <article className="feedback-detail original">
      <div className="feedback-detail__label"><ScanText /><span>原句</span></div>
      <p lang="en">{sentence.prompt}</p>
    </article>
    <article className="feedback-detail response">
      <div className="feedback-detail__label"><Mic /><span>你的复述</span>{result?.accuracy != null && <b>{result.accuracy}% 匹配</b>}</div>
      <p lang="en" className={!result?.transcript ? 'muted' : ''}>{result?.transcript || '当前浏览器没有返回识别文本，但录音仍已保留。'}</p>
    </article>
    <article className="feedback-detail advice">
      <div className="feedback-detail__label"><Sparkles /><span>本句建议</span></div>
      <strong>{advice.title}</strong>
      <p>{advice.detail}</p>
      {result?.durationSeconds ? <small>本次用时 {result.durationSeconds.toFixed(1)} 秒 · 目标 {sentence.durationSeconds} 秒内</small> : null}
    </article>
  </div>
}

function getFeedbackAdvice(sentence: ListenRepeatSentence, result: AttemptResult | null) {
  if (!result) return { title: '正在分析这次复述', detail: '反馈生成后，会指出最值得优先调整的一点。' }
  if (!result.transcript) return { title: '先获得一份可对照的转写', detail: '当前浏览器没有返回识别文本。可以先听自己的录音，再练一次；使用支持英文语音识别的浏览器会得到更具体的逐词反馈。' }
  if (result.missedPhrase) return { title: `优先补全“${result.missedPhrase}”`, detail: `先把原句按语块慢速说一遍，再隐藏原文完整复述；这一遍只关注缺失内容和正确语序，控制在 ${sentence.durationSeconds} 秒内。` }
  if ((result.accuracy ?? 0) >= 90) return { title: '内容已经很完整', detail: `下一遍保持关键词和语序不变，减少停顿并尝试一次完成，仍控制在 ${sentence.durationSeconds} 秒内。` }
  return { title: '先稳定语序，再追求速度', detail: `按页面中的语块顺序慢速复述一次，再隐藏原文完成整句；暂时不用加速，目标是让每个信息点都出现。` }
}

function ModeProgress({ mode }: { mode: PracticeMode }) {
  const modes: { id: PracticeMode; label: string }[] = [{ id: 'capture', label: '信息捕手' }, { id: 'puzzle', label: '句子拼图' }, { id: 'repeat', label: '精准复述' }]
  const current = modes.findIndex((item) => item.id === mode)
  return <div className="mode-progress">{modes.map((item, index) => <span key={item.id} className={index < current ? 'done' : index === current ? 'active' : ''}>{index < current ? '✓ ' : ''}{item.label}</span>)}</div>
}

function AudioPrompt({ played, prompt, canReveal = false, showPrompt = false, onTogglePrompt, onPlay }: { played: boolean; prompt: string; canReveal?: boolean; showPrompt?: boolean; onTogglePrompt?: () => void; onPlay: () => void }) {
  return <article className="audio-card"><button className="play-button" onClick={onPlay} aria-label="播放题目"><Volume2 /></button><div className={`wave ${played ? 'playing' : ''}`} aria-hidden="true">{[10,18,30,22,36,24,32,17,11].map((height, index) => <i key={index} style={{ height }} />)}</div><p>{showPrompt ? prompt : played ? '已播放，原文保持隐藏' : '点击播放，先不要看原文'}</p>{canReveal && <button className="prompt-toggle" onClick={onTogglePrompt}>{showPrompt ? <EyeOff /> : <Eye />}{showPrompt ? '隐藏原文' : '显示原文'}</button>}<small><Headphones />建议佩戴耳机</small></article>
}

function NavButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return <button className={active ? 'active' : ''} onClick={onClick}>{icon}<span>{label}</span></button>
}

function Milestone({ done, current, icon, title, text }: { done?: boolean; current?: boolean; icon: React.ReactNode; title: string; text: string }) {
  return <div className={`milestone ${done ? 'done' : ''} ${current ? 'current' : ''}`}><div className="milestone-icon">{icon}</div><div><strong>{title}</strong><p>{text}</p></div></div>
}

export default App

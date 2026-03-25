'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { initMediaPipe, setOnResults, stopCamera } from '../lib/mediapipe'

const VIDEO_W = 1280
const VIDEO_H = 720
const FINGER_TIPS = [8, 12, 16, 20]
const FINGER_PIPS = [6, 10, 14, 18]
const GUESS_OPTIONS = [0, 5, 10, 15, 20]
const COMP_FINGER_OPTIONS = [0, 5, 10]

// Chinese number words for speech
const ZH_NUMBERS   = { 0: '零', 5: '五', 10: '十', 15: '十五', 20: '二十' }
const ZH_COUNTDOWN = { 3: '三', 2: '二', 1: '一' }

// Danmu comment pools
const DANMU_GOLD = [  // supports computer 🤖
  '电脑必胜！', '人工智能天下第一！', '机器永不失败！', '算法无敌！',
  '科技就是力量！', '电脑赢定了！', '共产主义万岁！', 'AI加油！',
  '同志们，电脑必胜！', '五星红旗迎风飘！', '机器学习牛逼！',
]
const DANMU_RED = [   // supports player 🧑
  '人类加油！', '打败电脑！', '人定胜天！', '玩家必胜！',
  '加油加油！', '人类智慧无限！', '击败机器！', '革命者加油！',
  '人类万岁！', '手指不说谎！', '猜对了赢！',
]

function countFingers(landmarks) {
  if (!landmarks) return 0
  let n = 0
  for (let i = 0; i < FINGER_TIPS.length; i++) {
    if (landmarks[FINGER_TIPS[i]].y < landmarks[FINGER_PIPS[i]].y) n++
  }
  if (landmarks[4].y < landmarks[2].y) n++
  return n
}

function snapToFive(n) {
  return Math.min(10, Math.max(0, Math.round(n / 5) * 5))
}

function getComputerMove(history) {
  let bestCount = 0, bestFreq = -1
  for (const c of [0, 5, 10]) {
    if ((history[c] || 0) > bestFreq) { bestFreq = history[c] || 0; bestCount = c }
  }
  const compFingers = COMP_FINGER_OPTIONS[Math.floor(Math.random() * 3)]
  const compGuess = Math.min(20, Math.round((compFingers + bestCount) / 5) * 5)
  return { fingers: compFingers, guess: compGuess }
}

function speakChinese(text) {
  if (!window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'zh-CN'
  u.rate = 0.85
  window.speechSynthesis.speak(u)
}

function Hand({ count }) {
  if (count === 0)  return <span style={{ fontSize: '3.5rem', lineHeight: 1 }}>✊</span>
  if (count === 5)  return <span style={{ fontSize: '3.5rem', lineHeight: 1 }}>✋</span>
  if (count === 10) return <span style={{ fontSize: '3.5rem', lineHeight: 1 }}>✋✋</span>
  return <span style={{ fontSize: '2rem', fontWeight: 700 }}>{count}</span>
}

// Danmu layer — comments scroll across the screen
let danmuIdCounter = 0
function DanmuLayer({ active }) {
  const [comments, setComments] = useState([])

  useEffect(() => {
    if (!active) return
    const id = setInterval(() => {
      const isGold = Math.random() > 0.45
      const pool = isGold ? DANMU_GOLD : DANMU_RED
      const text = pool[Math.floor(Math.random() * pool.length)]
      const duration = 7 + Math.random() * 6  // 7–13s
      const top = 5 + Math.random() * 82       // 5–87% from top
      const key = danmuIdCounter++
      setComments(prev => [...prev.slice(-25), { key, text, isGold, duration, top }])
    }, 1200)
    return () => clearInterval(id)
  }, [active])

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 30, pointerEvents: 'none', overflow: 'hidden' }}>
      {comments.map(c => (
        <span
          key={c.key}
          className="danmu"
          style={{
            top: `${c.top}%`,
            color: c.isGold ? '#FFD700' : '#ff3333',
            animationDuration: `${c.duration}s`,
          }}
          onAnimationEnd={() => setComments(prev => prev.filter(d => d.key !== c.key))}
        >
          {c.text}
        </span>
      ))}
    </div>
  )
}

// Theme constants
const PANEL = {
  background: 'rgba(100, 0, 0, 0.92)',
  backdropFilter: 'blur(14px)',
  border: '2px solid #FFD700',
  borderRadius: '0.5rem',
  padding: '1.5rem 2rem',
  color: '#FFD700',
  textAlign: 'center',
  boxShadow: '0 0 30px rgba(255, 215, 0, 0.2)',
}

const BTN = {
  background: '#FFD700', color: '#6B0000', fontWeight: 900,
  fontSize: '1.1rem', padding: '0.75rem 2rem', borderRadius: '0.3rem',
  border: 'none', cursor: 'pointer', width: '100%',
  letterSpacing: '0.05em',
}

export default function PoseDetection() {
  const videoRef        = useRef(null)
  const canvasRef       = useRef(null)
  const fingersRef      = useRef(0)
  const isActiveRef     = useRef(false)
  const humanGuessRef   = useRef(null)
  const computerMoveRef = useRef(null)
  const timerRef        = useRef(null)
  const historyRef      = useRef({ 0: 1, 5: 1, 10: 1 })

  const [status,     setStatus]     = useState('initializing')
  const [phase,      setPhase]      = useState('idle')
  const [countdown,  setCountdown]  = useState(3)
  const [humanGuess, setHumanGuess] = useState(null)
  const [scores,     setScores]     = useState({ human: 0, computer: 0 })
  const [result,     setResult]     = useState(null)

  // ── MediaPipe ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const video  = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    const ctx = canvas.getContext('2d')
    canvas.width  = VIDEO_W
    canvas.height = VIDEO_H

    function resize() {
      const vw = window.innerWidth, vh = window.innerHeight
      const vA = VIDEO_W / VIDEO_H, sA = vw / vh
      if (sA > vA) {
        const h = vw / vA
        Object.assign(canvas.style, { width: `${vw}px`, height: `${h}px`, top: `${(vh - h) / 2}px`, left: '0px' })
      } else {
        const w = vh * vA
        Object.assign(canvas.style, { width: `${w}px`, height: `${vh}px`, left: `${(vw - w) / 2}px`, top: '0px' })
      }
    }
    resize()
    window.addEventListener('resize', resize)

    setOnResults((res) => {
      if (!isActiveRef.current) { isActiveRef.current = true; setStatus('active') }
      ctx.save()
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      // Chinese drama beauty filter: whiten, soften, smooth skin
      ctx.filter = 'brightness(1.35) contrast(0.82) saturate(0.65) blur(0.6px)'
      ctx.drawImage(res.image, 0, 0, canvas.width, canvas.height)
      ctx.filter = 'none'
      const DC = window.drawConnectors, DL = window.drawLandmarks, HC = window.HAND_CONNECTIONS
      if (res.leftHandLandmarks) {
        DC(ctx, res.leftHandLandmarks,  HC, { color: '#FFD700', lineWidth: 2 })
        DL(ctx, res.leftHandLandmarks,      { color: '#ffffff', lineWidth: 1, radius: 2 })
      }
      if (res.rightHandLandmarks) {
        DC(ctx, res.rightHandLandmarks, HC, { color: '#FFD700', lineWidth: 2 })
        DL(ctx, res.rightHandLandmarks,     { color: '#ffffff', lineWidth: 1, radius: 2 })
      }
      ctx.restore()
      fingersRef.current = countFingers(res.leftHandLandmarks) + countFingers(res.rightHandLandmarks)
    })

    initMediaPipe(video).catch(err => { setStatus('error'); console.error(err) })

    return () => {
      window.removeEventListener('resize', resize)
      stopCamera()
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  // ── Game logic ─────────────────────────────────────────────────────────────
  const resolveRound = useCallback(() => {
    const humanFingers = snapToFive(fingersRef.current)
    const { fingers: compFingers, guess: compGuess } = computerMoveRef.current
    const hGuess = humanGuessRef.current
    const total  = humanFingers + compFingers
    const humanWins = hGuess !== null && hGuess === total
    const compWins  = compGuess === total
    const outcome   = humanWins && !compWins ? 'human' : !humanWins && compWins ? 'computer' : 'tie'

    const h = historyRef.current
    h[humanFingers] = (h[humanFingers] || 0) + 1
    if (outcome === 'human')    { setScores(s => ({ ...s, human: s.human + 1 }));    speakChinese('喝啤酒！') }
    if (outcome === 'computer') { setScores(s => ({ ...s, computer: s.computer + 1 })); speakChinese('电脑必胜！') }
    if (outcome === 'tie')      speakChinese('平局！')
    setResult({ humanFingers, compFingers, hGuess, compGuess, total, outcome })
    setPhase('revealing')
  }, [])

  const startRound = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    computerMoveRef.current = getComputerMove(historyRef.current)
    humanGuessRef.current   = null
    setHumanGuess(null)
    setResult(null)
    setPhase('countdown')
    setCountdown(3)

    let n = 3
    timerRef.current = setInterval(() => {
      n--
      if (n > 0) {
        setCountdown(n)
        speakChinese(ZH_COUNTDOWN[n] ?? String(n))
      } else {
        clearInterval(timerRef.current)
        setCountdown(0)
        // Speak the computer's guess in Mandarin
        const guess = computerMoveRef.current?.guess
        if (guess !== undefined) speakChinese(ZH_NUMBERS[guess] ?? String(guess))
        setTimeout(resolveRound, 900)
      }
    }, 1000)
  }, [resolveRound])

  const selectGuess = useCallback((g) => {
    humanGuessRef.current = g
    setHumanGuess(g)
  }, [])

  // ── Render ─────────────────────────────────────────────────────────────────
  const isIdle      = phase === 'idle'
  const isCounting  = phase === 'countdown'
  const isRevealing = phase === 'revealing'
  const isGo        = isCounting && countdown === 0

  const outcomeText = result?.outcome === 'human'
    ? '🎉 人类胜利！' : result?.outcome === 'computer'
    ? '🤖 电脑必胜！' : '🤝 平局'

  return (
    <div id="video-container">

      {/* Danmu layer — always on */}
      <DanmuLayer active={status === 'active'} />

      {/* ★ Stars decorative corners */}
      {status === 'active' && <>
        <span style={{ position: 'absolute', top: 12, left: 16, fontSize: '1.4rem', zIndex: 25, color: '#FFD700', opacity: 0.7 }}>★ ★ ★ ★ ★</span>
        <span style={{ position: 'absolute', bottom: 12, right: 16, fontSize: '1.4rem', zIndex: 25, color: '#FFD700', opacity: 0.7 }}>★ ★ ★ ★ ★</span>
      </>}

      {/* Scoreboard */}
      {status === 'active' && (
        <div style={{ position: 'absolute', top: '1.5rem', zIndex: 22, display: 'flex', gap: '0', ...PANEL, padding: '0.5rem 0', overflow: 'hidden' }}>
          <div style={{ padding: '0 1.5rem' }}>
            <div style={{ fontSize: '0.6rem', letterSpacing: '0.12em', color: 'rgba(255,215,0,0.6)' }}>人类 HUMAN</div>
            <div style={{ fontSize: '2.2rem', fontWeight: 900 }}>{scores.human}</div>
          </div>
          <div style={{ width: 2, background: '#FFD700', opacity: 0.4 }} />
          <div style={{ padding: '0 1.5rem' }}>
            <div style={{ fontSize: '0.6rem', letterSpacing: '0.12em', color: 'rgba(255,215,0,0.6)' }}>电脑 CPU ☭</div>
            <div style={{ fontSize: '2.2rem', fontWeight: 900 }}>{scores.computer}</div>
          </div>
        </div>
      )}

      {/* Loading / error */}
      {status !== 'active' && (
        <div style={{ position: 'absolute', zIndex: 20, ...PANEL }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🐉</div>
          <div style={{ fontSize: '0.9rem', color: status === 'error' ? '#ff6666' : 'rgba(255,215,0,0.7)' }}>
            {status === 'error' ? '摄像头访问被拒绝' : '正在加载AI模型…'}
          </div>
        </div>
      )}

      {/* Idle */}
      {isIdle && status === 'active' && (
        <div style={{ position: 'absolute', zIndex: 20, ...PANEL, maxWidth: 340 }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.25rem' }}>🐉 猜拳 🐉</div>
          <div style={{ fontSize: '0.75rem', letterSpacing: '0.15em', color: 'rgba(255,215,0,0.6)', marginBottom: '0.75rem' }}>
            MORRA · 毛主席教导我们
          </div>
          <p style={{ fontSize: '0.82rem', color: 'rgba(255,215,0,0.8)', marginBottom: '1.25rem', lineHeight: 1.6 }}>
            出 <strong style={{ color: '#FFD700' }}>0、5、或10根</strong>手指<br />
            猜总数，先于电脑猜中者胜！
          </p>
          <button style={BTN} onClick={startRound}>开始游戏 ★</button>
        </div>
      )}

      {/* Countdown */}
      {isCounting && (
        <>
          <div style={{
            position: 'absolute', zIndex: 20,
            fontSize: isGo ? '7rem' : '20rem',
            fontWeight: 900,
            color: isGo ? '#FFD700' : '#ff3333',
            textShadow: isGo
              ? '0 0 60px rgba(255,215,0,0.8)'
              : '0 0 80px rgba(200,0,0,0.9)',
            userSelect: 'none', lineHeight: 1,
            transition: 'font-size 0.15s, color 0.2s',
          }}>
            {isGo ? '开始！' : countdown}
          </div>

          {!isGo && (
            <div style={{ position: 'absolute', bottom: '2rem', zIndex: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', color: 'rgba(255,215,0,0.7)', letterSpacing: '0.12em' }}>
                猜总数 GUESS THE TOTAL
              </div>
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                {GUESS_OPTIONS.map(g => (
                  <button key={g} onClick={() => selectGuess(g)} style={{
                    width: 62, height: 62, borderRadius: '0.3rem',
                    border: `2px solid ${humanGuess === g ? '#FFD700' : 'rgba(255,215,0,0.25)'}`,
                    background: humanGuess === g ? 'rgba(255,215,0,0.22)' : 'rgba(100,0,0,0.82)',
                    color: humanGuess === g ? '#FFD700' : 'rgba(255,215,0,0.6)',
                    fontSize: '1.3rem', fontWeight: 800, cursor: 'pointer',
                    transition: 'all 0.12s',
                    boxShadow: humanGuess === g ? '0 0 12px rgba(255,215,0,0.5)' : 'none',
                  }}>
                    {g}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: '0.7rem', color: 'rgba(255,215,0,0.4)' }}>
                {humanGuess !== null ? `你的猜测: ${humanGuess}` : '尚未选择'}
              </div>
            </div>
          )}
        </>
      )}

      {/* Result */}
      {isRevealing && result && (
        <div style={{ position: 'absolute', zIndex: 20, ...PANEL, minWidth: 340 }}>
          <div style={{ fontSize: '1.9rem', fontWeight: 900, marginBottom: '1rem' }}>
            {outcomeText}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
              <div style={{ fontSize: '0.6rem', color: 'rgba(255,215,0,0.6)', letterSpacing: '0.1em' }}>人类</div>
              <Hand count={result.humanFingers} />
              <div style={{ fontWeight: 700 }}>{result.humanFingers} 指</div>
            </div>
            <div style={{ width: 2, background: 'rgba(255,215,0,0.25)' }} />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
              <div style={{ fontSize: '0.6rem', color: 'rgba(255,215,0,0.6)', letterSpacing: '0.1em' }}>电脑 ☭</div>
              <Hand count={result.compFingers} />
              <div style={{ fontWeight: 700 }}>{result.compFingers} 指</div>
            </div>
          </div>

          <div style={{ fontSize: '2rem', fontWeight: 900, marginBottom: '0.75rem' }}>
            总数: {result.total}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginBottom: '1.25rem', fontSize: '0.88rem' }}>
            <div>
              你猜:{' '}
              <strong style={{ color: result.hGuess === result.total ? '#4ade80' : '#ff6666' }}>
                {result.hGuess ?? '—'} {result.hGuess === result.total ? '✓' : '✗'}
              </strong>
            </div>
            <div>
              电脑猜:{' '}
              <strong style={{ color: result.compGuess === result.total ? '#4ade80' : '#ff6666' }}>
                {result.compGuess} {result.compGuess === result.total ? '✓' : '✗'}
              </strong>
            </div>
          </div>

          <button style={BTN} onClick={() => setPhase('idle')}>下一局 🐉</button>
        </div>
      )}

      <video ref={videoRef} id="input_video" playsInline />
      <canvas ref={canvasRef} id="output_canvas" />
    </div>
  )
}

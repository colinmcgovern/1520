(globalThis.TURBOPACK || (globalThis.TURBOPACK = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/lib/mediapipe.js [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Module-level singleton — survives HMR when PoseDetection.jsx changes.
// Holistic WASM is initialized once. Camera is restarted with the new
// video element on each component mount (fast — no WASM reload needed).
__turbopack_context__.s([
    "initMediaPipe",
    ()=>initMediaPipe,
    "setOnResults",
    ()=>setOnResults,
    "stopCamera",
    ()=>stopCamera
]);
function loadScript(src) {
    return new Promise((resolve, reject)=>{
        if (document.querySelector('script[src="'.concat(src, '"]'))) {
            resolve();
            return;
        }
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
    });
}
const mp = {
    scriptsLoaded: false,
    holistic: null,
    camera: null,
    onResults: null
};
async function initMediaPipe(videoElement) {
    if (!mp.scriptsLoaded) {
        await Promise.all([
            loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/holistic/holistic.js'),
            loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js'),
            loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js')
        ]);
        mp.scriptsLoaded = true;
        mp.holistic = new window.Holistic({
            locateFile: (f)=>"https://cdn.jsdelivr.net/npm/@mediapipe/holistic/".concat(f)
        });
        mp.holistic.setOptions({
            modelComplexity: 1,
            smoothLandmarks: true,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });
    }
    // Always point to whatever callback the current component has set
    mp.holistic.onResults((r)=>{
        if (mp.onResults) mp.onResults(r);
    });
    // Restart camera with the (possibly new) video element from remounted component
    if (mp.camera) mp.camera.stop();
    mp.camera = new window.Camera(videoElement, {
        onFrame: async ()=>{
            await mp.holistic.send({
                image: videoElement
            });
        },
        width: 1280,
        height: 720
    });
    await mp.camera.start();
}
function setOnResults(fn) {
    mp.onResults = fn;
}
function stopCamera() {
    if (mp.camera) {
        mp.camera.stop();
        mp.camera = null;
    }
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/PoseDetection.jsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>PoseDetection
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$mediapipe$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/mediapipe.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
'use client';
;
;
const VIDEO_W = 1280;
const VIDEO_H = 720;
const FINGER_TIPS = [
    8,
    12,
    16,
    20
];
const FINGER_PIPS = [
    6,
    10,
    14,
    18
];
const GUESS_OPTIONS = [
    0,
    5,
    10,
    15,
    20
];
const COMP_FINGER_OPTIONS = [
    0,
    5,
    10
];
// Chinese number words for speech
const ZH_NUMBERS = {
    0: '零',
    5: '五',
    10: '十',
    15: '十五',
    20: '二十'
};
const ZH_COUNTDOWN = {
    3: '三',
    2: '二',
    1: '一'
};
// Danmu comment pools
const DANMU_GOLD = [
    '电脑必胜！',
    '人工智能天下第一！',
    '机器永不失败！',
    '算法无敌！',
    '科技就是力量！',
    '电脑赢定了！',
    '共产主义万岁！',
    'AI加油！',
    '同志们，电脑必胜！',
    '五星红旗迎风飘！',
    '机器学习牛逼！'
];
const DANMU_RED = [
    '人类加油！',
    '打败电脑！',
    '人定胜天！',
    '玩家必胜！',
    '加油加油！',
    '人类智慧无限！',
    '击败机器！',
    '革命者加油！',
    '人类万岁！',
    '手指不说谎！',
    '猜对了赢！'
];
function countFingers(landmarks) {
    if (!landmarks) return 0;
    let n = 0;
    for(let i = 0; i < FINGER_TIPS.length; i++){
        if (landmarks[FINGER_TIPS[i]].y < landmarks[FINGER_PIPS[i]].y) n++;
    }
    if (landmarks[4].y < landmarks[2].y) n++;
    return n;
}
function snapToFive(n) {
    return Math.min(10, Math.max(0, Math.round(n / 5) * 5));
}
function getComputerMove(history) {
    let bestCount = 0, bestFreq = -1;
    for (const c of [
        0,
        5,
        10
    ]){
        if ((history[c] || 0) > bestFreq) {
            bestFreq = history[c] || 0;
            bestCount = c;
        }
    }
    const compFingers = COMP_FINGER_OPTIONS[Math.floor(Math.random() * 3)];
    const compGuess = Math.min(20, Math.round((compFingers + bestCount) / 5) * 5);
    return {
        fingers: compFingers,
        guess: compGuess
    };
}
function speakChinese(text) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
}
function Hand(param) {
    let { count } = param;
    if (count === 0) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        style: {
            fontSize: '3.5rem',
            lineHeight: 1
        },
        children: "✊"
    }, void 0, false, {
        fileName: "[project]/components/PoseDetection.jsx",
        lineNumber: 63,
        columnNumber: 28
    }, this);
    if (count === 5) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        style: {
            fontSize: '3.5rem',
            lineHeight: 1
        },
        children: "✋"
    }, void 0, false, {
        fileName: "[project]/components/PoseDetection.jsx",
        lineNumber: 64,
        columnNumber: 28
    }, this);
    if (count === 10) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        style: {
            fontSize: '3.5rem',
            lineHeight: 1
        },
        children: "✋✋"
    }, void 0, false, {
        fileName: "[project]/components/PoseDetection.jsx",
        lineNumber: 65,
        columnNumber: 28
    }, this);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        style: {
            fontSize: '2rem',
            fontWeight: 700
        },
        children: count
    }, void 0, false, {
        fileName: "[project]/components/PoseDetection.jsx",
        lineNumber: 66,
        columnNumber: 10
    }, this);
}
_c = Hand;
// Danmu layer — comments scroll across the screen
let danmuIdCounter = 0;
function DanmuLayer(param) {
    let { active } = param;
    _s();
    const [comments, setComments] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "DanmuLayer.useEffect": ()=>{
            if (!active) return;
            const id = setInterval({
                "DanmuLayer.useEffect.id": ()=>{
                    const isGold = Math.random() > 0.45;
                    const pool = isGold ? DANMU_GOLD : DANMU_RED;
                    const text = pool[Math.floor(Math.random() * pool.length)];
                    const duration = 7 + Math.random() * 6 // 7–13s
                    ;
                    const top = 5 + Math.random() * 82 // 5–87% from top
                    ;
                    const key = danmuIdCounter++;
                    setComments({
                        "DanmuLayer.useEffect.id": (prev)=>[
                                ...prev.slice(-25),
                                {
                                    key,
                                    text,
                                    isGold,
                                    duration,
                                    top
                                }
                            ]
                    }["DanmuLayer.useEffect.id"]);
                }
            }["DanmuLayer.useEffect.id"], 1200);
            return ({
                "DanmuLayer.useEffect": ()=>clearInterval(id)
            })["DanmuLayer.useEffect"];
        }
    }["DanmuLayer.useEffect"], [
        active
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        style: {
            position: 'absolute',
            inset: 0,
            zIndex: 30,
            pointerEvents: 'none',
            overflow: 'hidden'
        },
        children: comments.map((c)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "danmu",
                style: {
                    top: "".concat(c.top, "%"),
                    color: c.isGold ? '#FFD700' : '#ff3333',
                    animationDuration: "".concat(c.duration, "s")
                },
                onAnimationEnd: ()=>setComments((prev)=>prev.filter((d)=>d.key !== c.key)),
                children: c.text
            }, c.key, false, {
                fileName: "[project]/components/PoseDetection.jsx",
                lineNumber: 91,
                columnNumber: 9
            }, this))
    }, void 0, false, {
        fileName: "[project]/components/PoseDetection.jsx",
        lineNumber: 89,
        columnNumber: 5
    }, this);
}
_s(DanmuLayer, "ByfV/t0DOiJY0nGyfgV+6QjIggQ=");
_c1 = DanmuLayer;
// Theme constants
const PANEL = {
    background: 'rgba(100, 0, 0, 0.92)',
    backdropFilter: 'blur(14px)',
    border: '2px solid #FFD700',
    borderRadius: '0.5rem',
    padding: '1.5rem 2rem',
    color: '#FFD700',
    textAlign: 'center',
    boxShadow: '0 0 30px rgba(255, 215, 0, 0.2)'
};
const BTN = {
    background: '#FFD700',
    color: '#6B0000',
    fontWeight: 900,
    fontSize: '1.1rem',
    padding: '0.75rem 2rem',
    borderRadius: '0.3rem',
    border: 'none',
    cursor: 'pointer',
    width: '100%',
    letterSpacing: '0.05em'
};
function PoseDetection() {
    _s1();
    const videoRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const canvasRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const fingersRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(0);
    const isActiveRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(false);
    const humanGuessRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const computerMoveRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const timerRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const historyRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])({
        0: 1,
        5: 1,
        10: 1
    });
    const [status, setStatus] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('initializing');
    const [phase, setPhase] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('idle');
    const [countdown, setCountdown] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(3);
    const [humanGuess, setHumanGuess] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [scores, setScores] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])({
        human: 0,
        computer: 0
    });
    const [result, setResult] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    // ── MediaPipe ──────────────────────────────────────────────────────────────
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "PoseDetection.useEffect": ()=>{
            const video = videoRef.current;
            const canvas = canvasRef.current;
            if (!video || !canvas) return;
            const ctx = canvas.getContext('2d');
            canvas.width = VIDEO_W;
            canvas.height = VIDEO_H;
            function resize() {
                const vw = window.innerWidth, vh = window.innerHeight;
                const vA = VIDEO_W / VIDEO_H, sA = vw / vh;
                if (sA > vA) {
                    const h = vw / vA;
                    Object.assign(canvas.style, {
                        width: "".concat(vw, "px"),
                        height: "".concat(h, "px"),
                        top: "".concat((vh - h) / 2, "px"),
                        left: '0px'
                    });
                } else {
                    const w = vh * vA;
                    Object.assign(canvas.style, {
                        width: "".concat(w, "px"),
                        height: "".concat(vh, "px"),
                        left: "".concat((vw - w) / 2, "px"),
                        top: '0px'
                    });
                }
            }
            resize();
            window.addEventListener('resize', resize);
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$mediapipe$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["setOnResults"])({
                "PoseDetection.useEffect": (res)=>{
                    if (!isActiveRef.current) {
                        isActiveRef.current = true;
                        setStatus('active');
                    }
                    ctx.save();
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    // Chinese drama beauty filter: whiten, soften, smooth skin
                    ctx.filter = 'brightness(1.35) contrast(0.82) saturate(0.65) blur(0.6px)';
                    ctx.drawImage(res.image, 0, 0, canvas.width, canvas.height);
                    ctx.filter = 'none';
                    const DC = window.drawConnectors, DL = window.drawLandmarks, HC = window.HAND_CONNECTIONS;
                    if (res.leftHandLandmarks) {
                        DC(ctx, res.leftHandLandmarks, HC, {
                            color: '#FFD700',
                            lineWidth: 2
                        });
                        DL(ctx, res.leftHandLandmarks, {
                            color: '#ffffff',
                            lineWidth: 1,
                            radius: 2
                        });
                    }
                    if (res.rightHandLandmarks) {
                        DC(ctx, res.rightHandLandmarks, HC, {
                            color: '#FFD700',
                            lineWidth: 2
                        });
                        DL(ctx, res.rightHandLandmarks, {
                            color: '#ffffff',
                            lineWidth: 1,
                            radius: 2
                        });
                    }
                    ctx.restore();
                    fingersRef.current = countFingers(res.leftHandLandmarks) + countFingers(res.rightHandLandmarks);
                }
            }["PoseDetection.useEffect"]);
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$mediapipe$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["initMediaPipe"])(video).catch({
                "PoseDetection.useEffect": (err)=>{
                    setStatus('error');
                    console.error(err);
                }
            }["PoseDetection.useEffect"]);
            return ({
                "PoseDetection.useEffect": ()=>{
                    window.removeEventListener('resize', resize);
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$mediapipe$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["stopCamera"])();
                    if (timerRef.current) clearInterval(timerRef.current);
                }
            })["PoseDetection.useEffect"];
        }
    }["PoseDetection.useEffect"], []);
    // ── Game logic ─────────────────────────────────────────────────────────────
    const resolveRound = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "PoseDetection.useCallback[resolveRound]": ()=>{
            const humanFingers = snapToFive(fingersRef.current);
            const { fingers: compFingers, guess: compGuess } = computerMoveRef.current;
            const hGuess = humanGuessRef.current;
            const total = humanFingers + compFingers;
            const humanWins = hGuess !== null && hGuess === total;
            const compWins = compGuess === total;
            const outcome = humanWins && !compWins ? 'human' : !humanWins && compWins ? 'computer' : 'tie';
            const h = historyRef.current;
            h[humanFingers] = (h[humanFingers] || 0) + 1;
            if (outcome === 'human') {
                setScores({
                    "PoseDetection.useCallback[resolveRound]": (s)=>({
                            ...s,
                            human: s.human + 1
                        })
                }["PoseDetection.useCallback[resolveRound]"]);
                speakChinese('喝啤酒！');
            }
            if (outcome === 'computer') {
                setScores({
                    "PoseDetection.useCallback[resolveRound]": (s)=>({
                            ...s,
                            computer: s.computer + 1
                        })
                }["PoseDetection.useCallback[resolveRound]"]);
                speakChinese('电脑必胜！');
            }
            if (outcome === 'tie') speakChinese('平局！');
            setResult({
                humanFingers,
                compFingers,
                hGuess,
                compGuess,
                total,
                outcome
            });
            setPhase('revealing');
        }
    }["PoseDetection.useCallback[resolveRound]"], []);
    const startRound = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "PoseDetection.useCallback[startRound]": ()=>{
            if (timerRef.current) clearInterval(timerRef.current);
            computerMoveRef.current = getComputerMove(historyRef.current);
            humanGuessRef.current = null;
            setHumanGuess(null);
            setResult(null);
            setPhase('countdown');
            setCountdown(3);
            let n = 3;
            timerRef.current = setInterval({
                "PoseDetection.useCallback[startRound]": ()=>{
                    n--;
                    if (n > 0) {
                        setCountdown(n);
                        var _ZH_COUNTDOWN_n;
                        speakChinese((_ZH_COUNTDOWN_n = ZH_COUNTDOWN[n]) !== null && _ZH_COUNTDOWN_n !== void 0 ? _ZH_COUNTDOWN_n : String(n));
                    } else {
                        var _computerMoveRef_current;
                        clearInterval(timerRef.current);
                        setCountdown(0);
                        // Speak the computer's guess in Mandarin
                        const guess = (_computerMoveRef_current = computerMoveRef.current) === null || _computerMoveRef_current === void 0 ? void 0 : _computerMoveRef_current.guess;
                        var _ZH_NUMBERS_guess;
                        if (guess !== undefined) speakChinese((_ZH_NUMBERS_guess = ZH_NUMBERS[guess]) !== null && _ZH_NUMBERS_guess !== void 0 ? _ZH_NUMBERS_guess : String(guess));
                        setTimeout(resolveRound, 900);
                    }
                }
            }["PoseDetection.useCallback[startRound]"], 1000);
        }
    }["PoseDetection.useCallback[startRound]"], [
        resolveRound
    ]);
    const selectGuess = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "PoseDetection.useCallback[selectGuess]": (g)=>{
            humanGuessRef.current = g;
            setHumanGuess(g);
        }
    }["PoseDetection.useCallback[selectGuess]"], []);
    // ── Render ─────────────────────────────────────────────────────────────────
    const isIdle = phase === 'idle';
    const isCounting = phase === 'countdown';
    const isRevealing = phase === 'revealing';
    const isGo = isCounting && countdown === 0;
    const outcomeText = (result === null || result === void 0 ? void 0 : result.outcome) === 'human' ? '🎉 人类胜利！' : (result === null || result === void 0 ? void 0 : result.outcome) === 'computer' ? '🤖 电脑必胜！' : '🤝 平局';
    var _result_hGuess;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        id: "video-container",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(DanmuLayer, {
                active: status === 'active'
            }, void 0, false, {
                fileName: "[project]/components/PoseDetection.jsx",
                lineNumber: 262,
                columnNumber: 7
            }, this),
            status === 'active' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        style: {
                            position: 'absolute',
                            top: 12,
                            left: 16,
                            fontSize: '1.4rem',
                            zIndex: 25,
                            color: '#FFD700',
                            opacity: 0.7
                        },
                        children: "★ ★ ★ ★ ★"
                    }, void 0, false, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 266,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        style: {
                            position: 'absolute',
                            bottom: 12,
                            right: 16,
                            fontSize: '1.4rem',
                            zIndex: 25,
                            color: '#FFD700',
                            opacity: 0.7
                        },
                        children: "★ ★ ★ ★ ★"
                    }, void 0, false, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 267,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true),
            status === 'active' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    position: 'absolute',
                    top: '1.5rem',
                    zIndex: 22,
                    display: 'flex',
                    gap: '0',
                    ...PANEL,
                    padding: '0.5rem 0',
                    overflow: 'hidden'
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            padding: '0 1.5rem'
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    fontSize: '0.6rem',
                                    letterSpacing: '0.12em',
                                    color: 'rgba(255,215,0,0.6)'
                                },
                                children: "人类 HUMAN"
                            }, void 0, false, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 274,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    fontSize: '2.2rem',
                                    fontWeight: 900
                                },
                                children: scores.human
                            }, void 0, false, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 275,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 273,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            width: 2,
                            background: '#FFD700',
                            opacity: 0.4
                        }
                    }, void 0, false, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 277,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            padding: '0 1.5rem'
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    fontSize: '0.6rem',
                                    letterSpacing: '0.12em',
                                    color: 'rgba(255,215,0,0.6)'
                                },
                                children: "电脑 CPU ☭"
                            }, void 0, false, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 279,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    fontSize: '2.2rem',
                                    fontWeight: 900
                                },
                                children: scores.computer
                            }, void 0, false, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 280,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 278,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/PoseDetection.jsx",
                lineNumber: 272,
                columnNumber: 9
            }, this),
            status !== 'active' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    position: 'absolute',
                    zIndex: 20,
                    ...PANEL
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            fontSize: '2rem',
                            marginBottom: '0.5rem'
                        },
                        children: "🐉"
                    }, void 0, false, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 288,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            fontSize: '0.9rem',
                            color: status === 'error' ? '#ff6666' : 'rgba(255,215,0,0.7)'
                        },
                        children: status === 'error' ? '摄像头访问被拒绝' : '正在加载AI模型…'
                    }, void 0, false, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 289,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/PoseDetection.jsx",
                lineNumber: 287,
                columnNumber: 9
            }, this),
            isIdle && status === 'active' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    position: 'absolute',
                    zIndex: 20,
                    ...PANEL,
                    maxWidth: 340
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            fontSize: '2.5rem',
                            marginBottom: '0.25rem'
                        },
                        children: "🐉 猜拳 🐉"
                    }, void 0, false, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 298,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            fontSize: '0.75rem',
                            letterSpacing: '0.15em',
                            color: 'rgba(255,215,0,0.6)',
                            marginBottom: '0.75rem'
                        },
                        children: "MORRA · 毛主席教导我们"
                    }, void 0, false, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 299,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        style: {
                            fontSize: '0.82rem',
                            color: 'rgba(255,215,0,0.8)',
                            marginBottom: '1.25rem',
                            lineHeight: 1.6
                        },
                        children: [
                            "出 ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                style: {
                                    color: '#FFD700'
                                },
                                children: "0、5、或10根"
                            }, void 0, false, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 303,
                                columnNumber: 15
                            }, this),
                            "手指",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 303,
                                columnNumber: 71
                            }, this),
                            "猜总数，先于电脑猜中者胜！"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 302,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        style: BTN,
                        onClick: startRound,
                        children: "开始游戏 ★"
                    }, void 0, false, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 306,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/PoseDetection.jsx",
                lineNumber: 297,
                columnNumber: 9
            }, this),
            isCounting && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            position: 'absolute',
                            zIndex: 20,
                            fontSize: isGo ? '7rem' : '20rem',
                            fontWeight: 900,
                            color: isGo ? '#FFD700' : '#ff3333',
                            textShadow: isGo ? '0 0 60px rgba(255,215,0,0.8)' : '0 0 80px rgba(200,0,0,0.9)',
                            userSelect: 'none',
                            lineHeight: 1,
                            transition: 'font-size 0.15s, color 0.2s'
                        },
                        children: isGo ? '开始！' : countdown
                    }, void 0, false, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 313,
                        columnNumber: 11
                    }, this),
                    !isGo && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            position: 'absolute',
                            bottom: '2rem',
                            zIndex: 20,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '0.75rem'
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    fontSize: '0.75rem',
                                    color: 'rgba(255,215,0,0.7)',
                                    letterSpacing: '0.12em'
                                },
                                children: "猜总数 GUESS THE TOTAL"
                            }, void 0, false, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 329,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: 'flex',
                                    gap: '0.6rem'
                                },
                                children: GUESS_OPTIONS.map((g)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        onClick: ()=>selectGuess(g),
                                        style: {
                                            width: 62,
                                            height: 62,
                                            borderRadius: '0.3rem',
                                            border: "2px solid ".concat(humanGuess === g ? '#FFD700' : 'rgba(255,215,0,0.25)'),
                                            background: humanGuess === g ? 'rgba(255,215,0,0.22)' : 'rgba(100,0,0,0.82)',
                                            color: humanGuess === g ? '#FFD700' : 'rgba(255,215,0,0.6)',
                                            fontSize: '1.3rem',
                                            fontWeight: 800,
                                            cursor: 'pointer',
                                            transition: 'all 0.12s',
                                            boxShadow: humanGuess === g ? '0 0 12px rgba(255,215,0,0.5)' : 'none'
                                        },
                                        children: g
                                    }, g, false, {
                                        fileName: "[project]/components/PoseDetection.jsx",
                                        lineNumber: 334,
                                        columnNumber: 19
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 332,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    fontSize: '0.7rem',
                                    color: 'rgba(255,215,0,0.4)'
                                },
                                children: humanGuess !== null ? "你的猜测: ".concat(humanGuess) : '尚未选择'
                            }, void 0, false, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 347,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 328,
                        columnNumber: 13
                    }, this)
                ]
            }, void 0, true),
            isRevealing && result && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    position: 'absolute',
                    zIndex: 20,
                    ...PANEL,
                    minWidth: 340
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            fontSize: '1.9rem',
                            fontWeight: 900,
                            marginBottom: '1rem'
                        },
                        children: outcomeText
                    }, void 0, false, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 358,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            display: 'flex',
                            justifyContent: 'center',
                            gap: '2rem',
                            marginBottom: '1rem'
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '0.4rem'
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            fontSize: '0.6rem',
                                            color: 'rgba(255,215,0,0.6)',
                                            letterSpacing: '0.1em'
                                        },
                                        children: "人类"
                                    }, void 0, false, {
                                        fileName: "[project]/components/PoseDetection.jsx",
                                        lineNumber: 364,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Hand, {
                                        count: result.humanFingers
                                    }, void 0, false, {
                                        fileName: "[project]/components/PoseDetection.jsx",
                                        lineNumber: 365,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            fontWeight: 700
                                        },
                                        children: [
                                            result.humanFingers,
                                            " 指"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/PoseDetection.jsx",
                                        lineNumber: 366,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 363,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    width: 2,
                                    background: 'rgba(255,215,0,0.25)'
                                }
                            }, void 0, false, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 368,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '0.4rem'
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            fontSize: '0.6rem',
                                            color: 'rgba(255,215,0,0.6)',
                                            letterSpacing: '0.1em'
                                        },
                                        children: "电脑 ☭"
                                    }, void 0, false, {
                                        fileName: "[project]/components/PoseDetection.jsx",
                                        lineNumber: 370,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Hand, {
                                        count: result.compFingers
                                    }, void 0, false, {
                                        fileName: "[project]/components/PoseDetection.jsx",
                                        lineNumber: 371,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            fontWeight: 700
                                        },
                                        children: [
                                            result.compFingers,
                                            " 指"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/PoseDetection.jsx",
                                        lineNumber: 372,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 369,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 362,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            fontSize: '2rem',
                            fontWeight: 900,
                            marginBottom: '0.75rem'
                        },
                        children: [
                            "总数: ",
                            result.total
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 376,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            display: 'flex',
                            justifyContent: 'center',
                            gap: '2rem',
                            marginBottom: '1.25rem',
                            fontSize: '0.88rem'
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    "你猜:",
                                    ' ',
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                        style: {
                                            color: result.hGuess === result.total ? '#4ade80' : '#ff6666'
                                        },
                                        children: [
                                            (_result_hGuess = result.hGuess) !== null && _result_hGuess !== void 0 ? _result_hGuess : '—',
                                            " ",
                                            result.hGuess === result.total ? '✓' : '✗'
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/PoseDetection.jsx",
                                        lineNumber: 383,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 381,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    "电脑猜:",
                                    ' ',
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                        style: {
                                            color: result.compGuess === result.total ? '#4ade80' : '#ff6666'
                                        },
                                        children: [
                                            result.compGuess,
                                            " ",
                                            result.compGuess === result.total ? '✓' : '✗'
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/PoseDetection.jsx",
                                        lineNumber: 389,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/PoseDetection.jsx",
                                lineNumber: 387,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 380,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        style: BTN,
                        onClick: ()=>setPhase('idle'),
                        children: "下一局 🐉"
                    }, void 0, false, {
                        fileName: "[project]/components/PoseDetection.jsx",
                        lineNumber: 395,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/PoseDetection.jsx",
                lineNumber: 357,
                columnNumber: 9
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("video", {
                ref: videoRef,
                id: "input_video",
                playsInline: true
            }, void 0, false, {
                fileName: "[project]/components/PoseDetection.jsx",
                lineNumber: 399,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("canvas", {
                ref: canvasRef,
                id: "output_canvas"
            }, void 0, false, {
                fileName: "[project]/components/PoseDetection.jsx",
                lineNumber: 400,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/PoseDetection.jsx",
        lineNumber: 259,
        columnNumber: 5
    }, this);
}
_s1(PoseDetection, "0wASSsvXh7i04jEr2LBzoVPioSU=");
_c2 = PoseDetection;
var _c, _c1, _c2;
__turbopack_context__.k.register(_c, "Hand");
__turbopack_context__.k.register(_c1, "DanmuLayer");
__turbopack_context__.k.register(_c2, "PoseDetection");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/node_modules/next/dist/compiled/react/cjs/react-jsx-dev-runtime.development.js [app-client] (ecmascript)", ((__turbopack_context__, module, exports) => {
"use strict";

/**
 * @license React
 * react-jsx-dev-runtime.development.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
"use strict";
"production" !== ("TURBOPACK compile-time value", "development") && function() {
    function getComponentNameFromType(type) {
        if (null == type) return null;
        if ("function" === typeof type) return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
        if ("string" === typeof type) return type;
        switch(type){
            case REACT_FRAGMENT_TYPE:
                return "Fragment";
            case REACT_PROFILER_TYPE:
                return "Profiler";
            case REACT_STRICT_MODE_TYPE:
                return "StrictMode";
            case REACT_SUSPENSE_TYPE:
                return "Suspense";
            case REACT_SUSPENSE_LIST_TYPE:
                return "SuspenseList";
            case REACT_ACTIVITY_TYPE:
                return "Activity";
        }
        if ("object" === typeof type) switch("number" === typeof type.tag && console.error("Received an unexpected object in getComponentNameFromType(). This is likely a bug in React. Please file an issue."), type.$$typeof){
            case REACT_PORTAL_TYPE:
                return "Portal";
            case REACT_CONTEXT_TYPE:
                return type.displayName || "Context";
            case REACT_CONSUMER_TYPE:
                return (type._context.displayName || "Context") + ".Consumer";
            case REACT_FORWARD_REF_TYPE:
                var innerType = type.render;
                type = type.displayName;
                type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
                return type;
            case REACT_MEMO_TYPE:
                return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
            case REACT_LAZY_TYPE:
                innerType = type._payload;
                type = type._init;
                try {
                    return getComponentNameFromType(type(innerType));
                } catch (x) {}
        }
        return null;
    }
    function testStringCoercion(value) {
        return "" + value;
    }
    function checkKeyStringCoercion(value) {
        try {
            testStringCoercion(value);
            var JSCompiler_inline_result = !1;
        } catch (e) {
            JSCompiler_inline_result = !0;
        }
        if (JSCompiler_inline_result) {
            JSCompiler_inline_result = console;
            var JSCompiler_temp_const = JSCompiler_inline_result.error;
            var JSCompiler_inline_result$jscomp$0 = "function" === typeof Symbol && Symbol.toStringTag && value[Symbol.toStringTag] || value.constructor.name || "Object";
            JSCompiler_temp_const.call(JSCompiler_inline_result, "The provided key is an unsupported type %s. This value must be coerced to a string before using it here.", JSCompiler_inline_result$jscomp$0);
            return testStringCoercion(value);
        }
    }
    function getTaskName(type) {
        if (type === REACT_FRAGMENT_TYPE) return "<>";
        if ("object" === typeof type && null !== type && type.$$typeof === REACT_LAZY_TYPE) return "<...>";
        try {
            var name = getComponentNameFromType(type);
            return name ? "<" + name + ">" : "<...>";
        } catch (x) {
            return "<...>";
        }
    }
    function getOwner() {
        var dispatcher = ReactSharedInternals.A;
        return null === dispatcher ? null : dispatcher.getOwner();
    }
    function UnknownOwner() {
        return Error("react-stack-top-frame");
    }
    function hasValidKey(config) {
        if (hasOwnProperty.call(config, "key")) {
            var getter = Object.getOwnPropertyDescriptor(config, "key").get;
            if (getter && getter.isReactWarning) return !1;
        }
        return void 0 !== config.key;
    }
    function defineKeyPropWarningGetter(props, displayName) {
        function warnAboutAccessingKey() {
            specialPropKeyWarningShown || (specialPropKeyWarningShown = !0, console.error("%s: `key` is not a prop. Trying to access it will result in `undefined` being returned. If you need to access the same value within the child component, you should pass it as a different prop. (https://react.dev/link/special-props)", displayName));
        }
        warnAboutAccessingKey.isReactWarning = !0;
        Object.defineProperty(props, "key", {
            get: warnAboutAccessingKey,
            configurable: !0
        });
    }
    function elementRefGetterWithDeprecationWarning() {
        var componentName = getComponentNameFromType(this.type);
        didWarnAboutElementRef[componentName] || (didWarnAboutElementRef[componentName] = !0, console.error("Accessing element.ref was removed in React 19. ref is now a regular prop. It will be removed from the JSX Element type in a future release."));
        componentName = this.props.ref;
        return void 0 !== componentName ? componentName : null;
    }
    function ReactElement(type, key, props, owner, debugStack, debugTask) {
        var refProp = props.ref;
        type = {
            $$typeof: REACT_ELEMENT_TYPE,
            type: type,
            key: key,
            props: props,
            _owner: owner
        };
        null !== (void 0 !== refProp ? refProp : null) ? Object.defineProperty(type, "ref", {
            enumerable: !1,
            get: elementRefGetterWithDeprecationWarning
        }) : Object.defineProperty(type, "ref", {
            enumerable: !1,
            value: null
        });
        type._store = {};
        Object.defineProperty(type._store, "validated", {
            configurable: !1,
            enumerable: !1,
            writable: !0,
            value: 0
        });
        Object.defineProperty(type, "_debugInfo", {
            configurable: !1,
            enumerable: !1,
            writable: !0,
            value: null
        });
        Object.defineProperty(type, "_debugStack", {
            configurable: !1,
            enumerable: !1,
            writable: !0,
            value: debugStack
        });
        Object.defineProperty(type, "_debugTask", {
            configurable: !1,
            enumerable: !1,
            writable: !0,
            value: debugTask
        });
        Object.freeze && (Object.freeze(type.props), Object.freeze(type));
        return type;
    }
    function jsxDEVImpl(type, config, maybeKey, isStaticChildren, debugStack, debugTask) {
        var children = config.children;
        if (void 0 !== children) if (isStaticChildren) if (isArrayImpl(children)) {
            for(isStaticChildren = 0; isStaticChildren < children.length; isStaticChildren++)validateChildKeys(children[isStaticChildren]);
            Object.freeze && Object.freeze(children);
        } else console.error("React.jsx: Static children should always be an array. You are likely explicitly calling React.jsxs or React.jsxDEV. Use the Babel transform instead.");
        else validateChildKeys(children);
        if (hasOwnProperty.call(config, "key")) {
            children = getComponentNameFromType(type);
            var keys = Object.keys(config).filter(function(k) {
                return "key" !== k;
            });
            isStaticChildren = 0 < keys.length ? "{key: someKey, " + keys.join(": ..., ") + ": ...}" : "{key: someKey}";
            didWarnAboutKeySpread[children + isStaticChildren] || (keys = 0 < keys.length ? "{" + keys.join(": ..., ") + ": ...}" : "{}", console.error('A props object containing a "key" prop is being spread into JSX:\n  let props = %s;\n  <%s {...props} />\nReact keys must be passed directly to JSX without using spread:\n  let props = %s;\n  <%s key={someKey} {...props} />', isStaticChildren, children, keys, children), didWarnAboutKeySpread[children + isStaticChildren] = !0);
        }
        children = null;
        void 0 !== maybeKey && (checkKeyStringCoercion(maybeKey), children = "" + maybeKey);
        hasValidKey(config) && (checkKeyStringCoercion(config.key), children = "" + config.key);
        if ("key" in config) {
            maybeKey = {};
            for(var propName in config)"key" !== propName && (maybeKey[propName] = config[propName]);
        } else maybeKey = config;
        children && defineKeyPropWarningGetter(maybeKey, "function" === typeof type ? type.displayName || type.name || "Unknown" : type);
        return ReactElement(type, children, maybeKey, getOwner(), debugStack, debugTask);
    }
    function validateChildKeys(node) {
        "object" === typeof node && null !== node && node.$$typeof === REACT_ELEMENT_TYPE && node._store && (node._store.validated = 1);
    }
    var React = __turbopack_context__.r("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)"), REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element"), REACT_PORTAL_TYPE = Symbol.for("react.portal"), REACT_FRAGMENT_TYPE = Symbol.for("react.fragment"), REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode"), REACT_PROFILER_TYPE = Symbol.for("react.profiler"), REACT_CONSUMER_TYPE = Symbol.for("react.consumer"), REACT_CONTEXT_TYPE = Symbol.for("react.context"), REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref"), REACT_SUSPENSE_TYPE = Symbol.for("react.suspense"), REACT_SUSPENSE_LIST_TYPE = Symbol.for("react.suspense_list"), REACT_MEMO_TYPE = Symbol.for("react.memo"), REACT_LAZY_TYPE = Symbol.for("react.lazy"), REACT_ACTIVITY_TYPE = Symbol.for("react.activity"), REACT_CLIENT_REFERENCE = Symbol.for("react.client.reference"), ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, hasOwnProperty = Object.prototype.hasOwnProperty, isArrayImpl = Array.isArray, createTask = console.createTask ? console.createTask : function() {
        return null;
    };
    React = {
        react_stack_bottom_frame: function(callStackForError) {
            return callStackForError();
        }
    };
    var specialPropKeyWarningShown;
    var didWarnAboutElementRef = {};
    var unknownOwnerDebugStack = React.react_stack_bottom_frame.bind(React, UnknownOwner)();
    var unknownOwnerDebugTask = createTask(getTaskName(UnknownOwner));
    var didWarnAboutKeySpread = {};
    exports.Fragment = REACT_FRAGMENT_TYPE;
    exports.jsxDEV = function(type, config, maybeKey, isStaticChildren) {
        var trackActualOwner = 1e4 > ReactSharedInternals.recentlyCreatedOwnerStacks++;
        return jsxDEVImpl(type, config, maybeKey, isStaticChildren, trackActualOwner ? Error("react-stack-top-frame") : unknownOwnerDebugStack, trackActualOwner ? createTask(getTaskName(type)) : unknownOwnerDebugTask);
    };
}();
}),
"[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)", ((__turbopack_context__, module, exports) => {
"use strict";

var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
'use strict';
if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
;
else {
    module.exports = __turbopack_context__.r("[project]/node_modules/next/dist/compiled/react/cjs/react-jsx-dev-runtime.development.js [app-client] (ecmascript)");
}
}),
]);

//# sourceMappingURL=_83d15dc1._.js.map
"use client"

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react"
import { useChristmasSeason } from "./useChristmasSeason"

/*
 * Коледна гирлянда под хедъра: елхови клонки със златни мъниста (рисувани веднъж
 * на canvas), светещи лампички, червени панделки и висящи играчки.
 * Слага се вътре в <header>, затова остава горе и при скрол.
 */

/* Детерминиран генератор: украсата изглежда еднакво при всяко зареждане. */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const BULB_COLORS = ["red", "gold", "green", "blue", "warm"] as const
type BulbColor = (typeof BULB_COLORS)[number]

const BULB_GLASS: Record<BulbColor, [string, string, string]> = {
  red: ["#ffd9d4", "#ff2436", "#8f000e"],
  gold: ["#fff8dc", "#ffbf2e", "#a86400"],
  green: ["#d6ffe6", "#1ec46a", "#06592b"],
  blue: ["#e0ebff", "#3a84ff", "#103a99"],
  warm: ["#ffffff", "#fff1c9", "#cf9c3c"],
}
const BULB_GLOW: Record<BulbColor, string> = {
  red: "rgba(255, 36, 54, 0.55)",
  gold: "rgba(255, 186, 40, 0.62)",
  green: "rgba(24, 200, 106, 0.5)",
  blue: "rgba(58, 132, 255, 0.5)",
  warm: "rgba(255, 206, 110, 0.7)",
}

type Tone = "red" | "green" | "blue"
const ORN_GLASS: Record<Tone, [string, string, string, string]> = {
  red: ["#ffe1dc", "#f0192b", "#a3000f", "#4f0007"],
  green: ["#dcffe9", "#1fa95b", "#0a5c30", "#032a15"],
  blue: ["#e2ecff", "#336fe6", "#143a8e", "#081c4c"],
}

type Bulb = { x: number; y: number; rot: number; color: BulbColor; d: number; dl: number }
type Orn = { x: number; y: number; len: number; kind: "ball" | "star" | "drop"; tone: Tone; size: number; sw: number; swd: number }
type Glint = { x: number; y: number; s: number; d: number; dl: number }
type Curve = { A: number; sag: number; sw: number; n: number }
type Layout = Curve & {
  W: number
  H: number
  k: number
  pine: number
  bulbW: number
  bowW: number
  bulbs: Bulb[]
  bows: number[]
  orns: Orn[]
  glints: Glint[]
}

/* Точка от гирляндата: всяка дъга е парабола между две закачалки. */
function curveAt(c: Curve, x: number) {
  const i = Math.min(c.n - 1, Math.max(0, Math.floor(x / c.sw)))
  const t = (x - i * c.sw) / c.sw
  return {
    t,
    y: c.A + 4 * c.sag * t * (1 - t),
    m: (4 * c.sag * (1 - 2 * t)) / c.sw, // наклон dy/dx
  }
}

function buildLayout(W: number): Layout {
  const mobile = W < 640
  const wide = W >= 1360
  const k = mobile ? 0.78 : W < 1024 ? 0.9 : 1
  const A = Math.round(17 * k)
  const sag = mobile ? 10 : W < 1024 ? 15 : 18
  const n = Math.max(2, Math.round(W / (mobile ? 118 : W < 1024 ? 150 : 180)))
  const sw = W / n
  const pine = 12 * k
  const H = Math.ceil(A + sag + pine + 18 * k)
  const c: Curve = { A, sag, sw, n }
  const rnd = mulberry32(1225)

  const per = mobile ? 3 : 4
  const bulbs: Bulb[] = []
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < per; j++) {
      const x = (i + (j + 0.5) / per) * sw
      const { y, m } = curveAt(c, x)
      const len = Math.hypot(1, m)
      const drop = pine * 0.5
      const d = 1.9 + rnd() * 2.9
      bulbs.push({
        x: x - (m / len) * drop,
        y: y + drop / len,
        rot: ((Math.atan(m) * 180) / Math.PI) * 0.75 + (rnd() - 0.5) * 10,
        color: BULB_COLORS[(i * per + j) % BULB_COLORS.length],
        d,
        dl: -rnd() * d,
      })
    }
  }

  const bows = Array.from({ length: n - 1 }, (_, i) => (i + 1) * sw)

  // Играчките висят по краищата, за да не закриват текста.
  const specs: Array<[number, number, Orn["kind"], Tone, number]> = mobile
    ? [
        // на телефон отляво е значката „Отворено сега“, затова и двете са вдясно
        [0.8, 10, "ball", "red", 0.72],
        [0.93, 3, "star", "red", 0.72],
      ]
    : wide
      ? [
          [0.032, 64, "ball", "red", 1.15],
          [0.08, 22, "star", "red", 1],
          [0.92, 30, "ball", "green", 1],
          [0.968, 58, "drop", "blue", 1.12],
        ]
      : [
          [0.035, 26, "ball", "red", 0.85],
          [0.085, 6, "star", "red", 0.75],
          [0.915, 10, "ball", "green", 0.75],
          [0.965, 22, "drop", "blue", 0.85],
        ]
  const orns: Orn[] = specs.map(([f, len, kind, tone, size]) => {
    const x = f * W
    const swing = 4.2 + rnd() * 2.4
    return { x, y: curveAt(c, x).y, len, kind, tone, size, sw: swing, swd: -rnd() * swing }
  })

  const glints: Glint[] = []
  for (let i = 0; i < n; i++) {
    const x = (i + 0.2 + rnd() * 0.6) * sw
    const d = 3.8 + rnd() * 3.5
    glints.push({
      x,
      y: curveAt(c, x).y + (rnd() - 0.5) * pine * 1.6,
      s: (0.7 + rnd() * 0.6) * k,
      d,
      dl: -rnd() * d,
    })
  }

  return {
    ...c,
    W,
    H,
    k,
    pine,
    bulbW: 13 * k,
    bowW: Math.round(mobile ? 30 : 44 * k),
    bulbs,
    bows,
    orns,
    glints,
  }
}

/* Клонките, инеят, мънистата и ягодките се рисуват веднъж при всяка смяна на ширината. */
function paintGarland(canvas: HTMLCanvasElement, L: Layout) {
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(L.W * dpr)
  canvas.height = Math.round(L.H * dpr)
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, L.W, L.H)

  const { A, sag, sw, n, pine, k, W } = L
  const rnd = mulberry32(2512)
  const TAU = Math.PI * 2

  // 1. Тъмна сърцевина с мека сянка отдолу
  ctx.save()
  ctx.shadowColor = "rgba(16, 40, 24, 0.3)"
  ctx.shadowBlur = 14 * k
  ctx.shadowOffsetY = 7 * k
  ctx.strokeStyle = "#0c2f1b"
  ctx.lineWidth = pine * 1.15
  ctx.lineCap = "round"
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    ctx.moveTo(i * sw, A)
    ctx.quadraticCurveTo((i + 0.5) * sw, A + 2 * sag, (i + 1) * sw, A)
  }
  ctx.stroke()
  ctx.restore()

  // 2. Елхови клонки на два пласта. Цветът зависи от височината: отгоре светлина, отдолу сянка.
  const layers = [
    { palette: ["#06200f", "#0a2b17", "#0e361e", "#134227", "#1a4f30"], step: 3.3, len: [10, 16], needle: 6.4, width: 1.15 },
    { palette: ["#103f24", "#17512f", "#1f623a", "#2b7447", "#3f8b5a", "#5aa572"], step: 4, len: [8, 13], needle: 5.6, width: 0.95 },
  ]
  ctx.lineCap = "round"
  for (const layer of layers) {
    const tiers = layer.palette.length
    const paths = layer.palette.map(() => new Path2D())
    for (let x = -14; x < W + 14; x += layer.step * k * (0.6 + rnd() * 0.8)) {
      const { t, y, m } = curveAt(L, x)
      const full = 0.75 + 0.35 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)))
      const nl = Math.hypot(1, m)
      const off = (rnd() - 0.5) * pine * 0.8
      const bx = x - (m / nl) * off
      const by = y + off / nl
      const ang = rnd() * TAU
      const len = (layer.len[0] + rnd() * (layer.len[1] - layer.len[0])) * full * k
      const ex = bx + Math.cos(ang) * len
      const ey = by + Math.sin(ang) * len * 0.7
      // -1 = горе, +1 = долу спрямо средата на гирляндата
      const v = ((by + ey) / 2 - y) / (pine * 1.2)
      const shade = Math.min(1, Math.max(0, 0.55 - v * 0.55 + (rnd() - 0.5) * 0.45))
      const p = paths[Math.min(tiers - 1, Math.floor(shade * tiers))]
      p.moveTo(bx, by)
      p.lineTo(ex, ey)
      const a0 = Math.atan2(ey - by, ex - bx)
      const twig = Math.hypot(ex - bx, ey - by)
      for (let s = 1.2 * k; s < twig; s += 1.3 * k) {
        const f = s / twig
        const px = bx + (ex - bx) * f
        const py = by + (ey - by) * f
        const ln = layer.needle * k * (1 - 0.6 * f)
        for (const side of [-1, 1]) {
          const a = a0 + side * (0.58 + rnd() * 0.12)
          p.moveTo(px, py)
          p.lineTo(px + Math.cos(a) * ln, py + Math.sin(a) * ln)
        }
      }
    }
    ctx.lineWidth = layer.width * k
    layer.palette.forEach((color, i) => {
      ctx.strokeStyle = color
      ctx.stroke(paths[i])
    })
  }

  // 3. Иней по горния ръб на клонките
  ctx.fillStyle = "rgba(255, 255, 255, 0.88)"
  ctx.beginPath()
  for (let x = 0; x < W; x += 2.4 * k) {
    if (rnd() < 0.4) continue
    const { y } = curveAt(L, x)
    const fx = x + (rnd() - 0.5) * 2
    const fy = y - pine * (0.3 + rnd() * 0.45)
    const r = (0.55 + rnd() * 1.05) * k
    ctx.moveTo(fx + r, fy)
    ctx.arc(fx, fy, r, 0, TAU)
  }
  ctx.fill()

  // 4. Златна нишка с мъниста, по-дълбока от клонките
  const bead = (x: number, y: number) => {
    const r = 1.9 * k
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
    g.addColorStop(0, "#fffbe8")
    g.addColorStop(0.45, "#f3c246")
    g.addColorStop(1, "#8f5d00")
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
  }
  for (let i = 0; i < n; i++) {
    const x0 = i * sw + 7 * k
    const x1 = (i + 1) * sw - 7 * k
    const y0 = A + 3 * k
    const d = sag + 11 * k
    ctx.strokeStyle = "rgba(190, 136, 28, 0.85)"
    ctx.lineWidth = 0.8 * k
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.quadraticCurveTo((x0 + x1) / 2, y0 + 2 * d, x1, y0)
    ctx.stroke()
    let acc = 0
    let px = x0
    let py = y0
    for (let s = 0; s <= 240; s++) {
      const t = s / 240
      const x = x0 + (x1 - x0) * t
      const y = y0 + 4 * d * t * (1 - t)
      acc += Math.hypot(x - px, y - py)
      px = x
      py = y
      if (s === 0 || acc >= 5.2 * k) {
        acc = 0
        bead(x, y)
      }
    }
  }

  // 5. Гроздчета червени ягодки сред клонките
  const berry = (x: number, y: number, r: number) => {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
    g.addColorStop(0, "#ff8a8a")
    g.addColorStop(0.5, "#d4001a")
    g.addColorStop(1, "#66000b")
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)"
    ctx.beginPath()
    ctx.arc(x - r * 0.35, y - r * 0.38, r * 0.24, 0, TAU)
    ctx.fill()
  }
  for (let i = 0; i < n; i++) {
    const x = (i + 0.3 + rnd() * 0.4) * sw
    const y = curveAt(L, x).y - pine * 0.15
    const r = 2.5 * k
    berry(x - 2.4 * k, y + 0.9 * k, r)
    berry(x + 2.4 * k, y + 0.9 * k, r)
    berry(x, y - 1.7 * k, r)
  }
}

/* ---------- SVG части ---------- */

function Defs() {
  return (
    <svg className="xm-defs" width="0" height="0" focusable="false">
      <defs>
        {BULB_COLORS.map((c) => (
          <radialGradient key={c} id={`xm-b-${c}`} cx="0.38" cy="0.4" r="0.72">
            <stop offset="0" stopColor={BULB_GLASS[c][0]} />
            <stop offset="0.42" stopColor={BULB_GLASS[c][1]} />
            <stop offset="1" stopColor={BULB_GLASS[c][2]} />
          </radialGradient>
        ))}
        {(Object.keys(ORN_GLASS) as Tone[]).map((t) => (
          <radialGradient key={t} id={`xm-o-${t}`} cx="0.36" cy="0.32" r="0.78">
            <stop offset="0" stopColor={ORN_GLASS[t][0]} />
            <stop offset="0.3" stopColor={ORN_GLASS[t][1]} />
            <stop offset="0.75" stopColor={ORN_GLASS[t][2]} />
            <stop offset="1" stopColor={ORN_GLASS[t][3]} />
          </radialGradient>
        ))}
        <linearGradient id="xm-cap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0d2416" />
          <stop offset="0.45" stopColor="#3d6a4c" />
          <stop offset="1" stopColor="#0d2416" />
        </linearGradient>
        <linearGradient id="xm-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8a5a06" />
          <stop offset="0.4" stopColor="#ffe9a3" />
          <stop offset="0.7" stopColor="#e2a92f" />
          <stop offset="1" stopColor="#7a4e04" />
        </linearGradient>
        <linearGradient id="xm-bow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff4256" />
          <stop offset="0.55" stopColor="#d3102b" />
          <stop offset="1" stopColor="#8c0618" />
        </linearGradient>
        <linearGradient id="xm-bow-tail" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b60b24" />
          <stop offset="1" stopColor="#6e0312" />
        </linearGradient>
        <radialGradient id="xm-glint" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#fff2b8" />
          <stop offset="1" stopColor="#f0b528" />
        </radialGradient>
      </defs>
    </svg>
  )
}

function BulbSvg({ color }: { color: BulbColor }) {
  return (
    <svg className="xm-bulb__svg" viewBox="-8 -7 16 30">
      <rect x="-3.6" y="-7" width="7.2" height="8.2" rx="1.4" fill="url(#xm-cap)" />
      <path d="M-3.6 -4.2h7.2M-3.6 -1.6h7.2" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" />
      <path
        d="M-3.4 0.6C-3.4 3.6 -6.6 6 -6.6 11C-6.6 16.5 -3 20.6 0 22.4C3 20.6 6.6 16.5 6.6 11C6.6 6 3.4 3.6 3.4 0.6Z"
        fill={`url(#xm-b-${color})`}
      />
      <ellipse cx="-2.7" cy="8.6" rx="1.25" ry="3.6" fill="#fff" opacity="0.8" transform="rotate(14 -2.7 8.6)" />
      <circle cx="2.5" cy="15.6" r="0.9" fill="#fff" opacity="0.5" />
    </svg>
  )
}

function Bow({ w }: { w: number }) {
  return (
    <svg width={w} height={(w * 50) / 60} viewBox="0 0 60 50">
      {/* опашки */}
      <path d="M28 23L16.5 47.5L22.2 45L24.6 49.6L33 25Z" fill="url(#xm-bow-tail)" stroke="#e7b23e" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M32 23L43.5 47.5L37.8 45L35.4 49.6L27 25Z" fill="url(#xm-bow-tail)" stroke="#e7b23e" strokeWidth="0.8" strokeLinejoin="round" />
      {/* бримки */}
      <path d="M30 21C22 8 5.5 2 3.6 14C2.2 24 16 27.5 30 21Z" fill="url(#xm-bow)" stroke="#e7b23e" strokeWidth="1" />
      <path d="M30 21C38 8 54.5 2 56.4 14C57.8 24 44 27.5 30 21Z" fill="url(#xm-bow)" stroke="#e7b23e" strokeWidth="1" />
      <path d="M30 21C22 15.5 12.5 13 9 17C14 22 22 23.4 30 21Z" fill="rgba(70,0,12,0.35)" />
      <path d="M30 21C38 15.5 47.5 13 51 17C46 22 38 23.4 30 21Z" fill="rgba(70,0,12,0.35)" />
      <path d="M8 11.5C12 6.5 19 7.6 24 12" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <path d="M52 11.5C48 6.5 41 7.6 36 12" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      {/* възел */}
      <rect x="25.2" y="15" width="9.6" height="11.5" rx="3.2" fill="url(#xm-bow)" stroke="#e7b23e" strokeWidth="1" />
      <path d="M27.4 17.6v6.2" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

function Ball({ tone, w }: { tone: Tone; w: number }) {
  const clip = useId()
  return (
    <svg width={w} height={(w * 52) / 40} viewBox="0 -8 40 52">
      <defs>
        <clipPath id={clip}>
          <circle cx="20" cy="25" r="18" />
        </clipPath>
      </defs>
      <circle cx="20" cy="-4.4" r="2.8" fill="none" stroke="#c9962b" strokeWidth="1.3" />
      <rect x="14.6" y="-1.8" width="10.8" height="7.8" rx="1.6" fill="url(#xm-gold)" />
      <path d="M14.6 0.8h10.8M14.6 3.2h10.8" stroke="rgba(110,70,0,0.35)" strokeWidth="0.6" />
      <circle cx="20" cy="25" r="18" fill={`url(#xm-o-${tone})`} />
      <g clipPath={`url(#${clip})`} fill="none">
        <path d="M0 23Q20 31.5 40 23" stroke="url(#xm-gold)" strokeWidth="2.6" />
        <path d="M0 17Q20 24.5 40 17" stroke="#ffd56b" strokeWidth="1.7" strokeDasharray="0.01 3.6" strokeLinecap="round" />
        <path d="M0 29.5Q20 37.5 40 29.5" stroke="#ffd56b" strokeWidth="1.7" strokeDasharray="0.01 3.6" strokeLinecap="round" />
      </g>
      <ellipse cx="12.6" cy="15" rx="3.8" ry="7" fill="#fff" opacity="0.5" transform="rotate(38 12.6 15)" />
      <circle cx="9.4" cy="24.5" r="1.3" fill="#fff" opacity="0.6" />
    </svg>
  )
}

function Star({ w }: { w: number }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? 18 : 7.6
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    return [Math.cos(a) * r, Math.sin(a) * r] as const
  })
  return (
    <svg width={w} height={(w * 44) / 40} viewBox="-20 -24 40 44">
      <circle cx="0" cy="-20.6" r="2.6" fill="none" stroke="#c9962b" strokeWidth="1.3" />
      {pts.map(([x, y], i) => {
        const [nx, ny] = pts[(i + 1) % 10]
        return (
          <path
            key={i}
            d={`M0 0L${x.toFixed(2)} ${y.toFixed(2)}L${nx.toFixed(2)} ${ny.toFixed(2)}Z`}
            fill={i % 2 === 0 ? "#ffe18a" : "#d99a1c"}
          />
        )
      })}
      <path d={`M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`} fill="none" stroke="#a46d0a" strokeWidth="0.7" strokeLinejoin="round" />
      <circle cx="0" cy="0" r="2.2" fill="#fffbe6" />
    </svg>
  )
}

function Finial({ tone, w }: { tone: Tone; w: number }) {
  return (
    <svg width={w} height={(w * 74) / 30} viewBox="0 -8 30 74">
      <circle cx="15" cy="-4.4" r="2.6" fill="none" stroke="#c9962b" strokeWidth="1.3" />
      <rect x="10" y="-1.8" width="10" height="8" rx="1.6" fill="url(#xm-gold)" />
      <path
        d="M15 6C26 10 29 22 22 32C19 37 16.5 46 15 65C13.5 46 11 37 8 32C1 22 4 10 15 6Z"
        fill={`url(#xm-o-${tone})`}
      />
      <path d="M15 6C20.5 14 20.5 27 15 65M15 6C9.5 14 9.5 27 15 65" stroke="#fff" strokeOpacity="0.28" strokeWidth="0.8" fill="none" />
      <ellipse cx="15" cy="32.6" rx="7.2" ry="1.7" fill="none" stroke="url(#xm-gold)" strokeWidth="1.4" />
      <ellipse cx="10.4" cy="17" rx="2.4" ry="6" fill="#fff" opacity="0.5" transform="rotate(14 10.4 17)" />
    </svg>
  )
}

function GlintSvg() {
  return (
    <svg viewBox="-7 -7 14 14" width="14" height="14">
      <path d="M0 -7L1.3 -1.3L7 0L1.3 1.3L0 7L-1.3 1.3L-7 0L-1.3 -1.3Z" fill="url(#xm-glint)" />
    </svg>
  )
}

/* ---------- Компонент ---------- */

export default function Garland() {
  const on = useChristmasSeason()
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = wrap.current
    if (!on || !el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [on])

  const L = useMemo(() => (width > 0 ? buildLayout(width) : null), [width])

  useEffect(() => {
    if (L && canvas.current) paintGarland(canvas.current, L)
  }, [L])

  if (!on) return null

  return (
    <div
      ref={wrap}
      className="xm-garland"
      aria-hidden="true"
      style={L ? { top: `calc(100% - ${L.A}px)`, height: L.H } : undefined}
    >
      {L && (
        <>
          <Defs />

          {L.orns.map((o, i) => {
            const w = o.kind === "drop" ? 21 * o.size : 30 * o.size
            return (
              <span key={`o${i}`} className="xm-orn" style={{ left: o.x, top: o.y - 6 }}>
                <span
                  className="xm-orn__swing"
                  style={{ "--len": `${o.len + 6}px`, "--sw": `${o.sw}s`, "--swd": `${o.swd}s` } as CSSProperties}
                >
                  <span className="xm-orn__thread" />
                  {o.kind === "ball" && <Ball tone={o.tone} w={w} />}
                  {o.kind === "star" && <Star w={w} />}
                  {o.kind === "drop" && <Finial tone={o.tone} w={w} />}
                </span>
              </span>
            )
          })}

          <canvas ref={canvas} className="xm-garland__pine" style={{ width: L.W, height: L.H }} />

          {L.bulbs.map((b, i) => (
            <span
              key={`b${i}`}
              className="xm-bulb"
              style={
                {
                  left: b.x,
                  top: b.y,
                  width: L.bulbW,
                  "--rot": `${b.rot.toFixed(1)}deg`,
                  "--d": `${b.d.toFixed(2)}s`,
                  "--dl": `${b.dl.toFixed(2)}s`,
                  "--glow": BULB_GLOW[b.color],
                } as CSSProperties
              }
            >
              <span className="xm-bulb__halo" />
              <BulbSvg color={b.color} />
              <span className="xm-bulb__core" />
            </span>
          ))}

          {L.bows.map((x, i) => (
            <span key={`w${i}`} className="xm-bow" style={{ left: x, top: L.A }}>
              <Bow w={L.bowW} />
            </span>
          ))}

          {L.glints.map((g, i) => (
            <span
              key={`g${i}`}
              className="xm-glint"
              style={
                {
                  left: g.x,
                  top: g.y,
                  "--s": g.s.toFixed(2),
                  "--d": `${g.d.toFixed(2)}s`,
                  "--dl": `${g.dl.toFixed(2)}s`,
                } as CSSProperties
              }
            >
              <GlintSvg />
            </span>
          ))}
        </>
      )}
    </div>
  )
}

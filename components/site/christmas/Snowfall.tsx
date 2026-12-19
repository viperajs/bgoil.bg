"use client"

import { useEffect, useRef } from "react"
import { useChristmasSeason } from "./useChristmasSeason"

/*
 * Падащ сняг върху целия публичен сайт: един canvas, който не пречи на кликовете.
 * Снежинките са бели с мек студен ореол, за да се виждат и на бял, и на червен фон.
 * Не тръгва при „намалено движение“ в настройките на устройството.
 */

type Flake = {
  x: number
  y: number
  r: number
  vy: number
  amp: number
  freq: number
  ph: number
  rot: number
  vr: number
  a: number
  depth: number
  crystal: boolean
}

const SPRITE = 32 // логически размер на спрайта; бялото ядро е с радиус 10

function makeDotSprite(dpr: number) {
  const c = document.createElement("canvas")
  c.width = c.height = SPRITE * dpr
  const g = c.getContext("2d")!
  g.scale(dpr, dpr)
  // Мека снежна топка: бяло ядро, леко леден край, без рязък контур.
  // Ледената сянка я прави видима на бял фон, а на червен изглежда просто бяла.
  const grd = g.createRadialGradient(SPRITE / 2, SPRITE / 2, 0, SPRITE / 2, SPRITE / 2, 13)
  grd.addColorStop(0, "rgba(250, 252, 255, 1)")
  grd.addColorStop(0.4, "rgba(232, 240, 250, 1)")
  grd.addColorStop(0.72, "rgba(190, 210, 234, 0.75)")
  grd.addColorStop(1, "rgba(190, 210, 234, 0)")
  g.fillStyle = grd
  g.beginPath()
  g.arc(SPRITE / 2, SPRITE / 2, 13, 0, Math.PI * 2)
  g.fill()
  return c
}

function makeCrystalSprite(dpr: number) {
  const c = document.createElement("canvas")
  c.width = c.height = SPRITE * dpr
  const g = c.getContext("2d")!
  g.scale(dpr, dpr)
  g.translate(SPRITE / 2, SPRITE / 2)
  const arm = 12.5
  const path = new Path2D()
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const ux = Math.cos(a)
    const uy = Math.sin(a)
    path.moveTo(0, 0)
    path.lineTo(ux * arm, uy * arm)
    for (const [at, len] of [
      [0.42, 4.2],
      [0.7, 3],
    ]) {
      const bx = ux * arm * at
      const by = uy * arm * at
      for (const side of [-1, 1]) {
        const b = a + side * 0.75
        path.moveTo(bx, by)
        path.lineTo(bx + Math.cos(b) * len, by + Math.sin(b) * len)
      }
    }
  }
  g.lineCap = "round"
  g.shadowColor = "rgba(60, 92, 136, 0.6)"
  g.shadowBlur = 2.5
  g.strokeStyle = "#f4f8fd"
  g.lineWidth = 1.7
  g.stroke(path)
  g.shadowBlur = 0
  g.fillStyle = "#ffffff"
  g.beginPath()
  g.arc(0, 0, 1.8, 0, Math.PI * 2)
  g.fill()
  return c
}

function spawn(w: number, h: number, anywhere: boolean): Flake {
  const depth = Math.random() // 0 = далеч, 1 = близо
  const crystal = Math.random() < 0.08
  const r = crystal ? 5 + Math.random() * 3.5 : 0.9 + depth * 2.5
  return {
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : -r * 3 - Math.random() * 60,
    r,
    depth,
    vy: crystal ? 34 + Math.random() * 20 : 20 + depth * 62 + Math.random() * 14,
    amp: 6 + Math.random() * 20,
    freq: 0.5 + Math.random() * 1.1,
    ph: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.9,
    a: crystal ? 0.95 : 0.5 + depth * 0.5,
    crystal,
  }
}

export default function Snowfall() {
  const on = useChristmasSeason()
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!on || !canvas) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let dpr = 0
    let w = 0
    let h = 0
    let dot = document.createElement("canvas")
    let crystal = dot
    let flakes: Flake[] = []
    let raf = 0
    let last = 0

    const resize = () => {
      const nextDpr = Math.min(2, window.devicePixelRatio || 1)
      if (nextDpr !== dpr) {
        dpr = nextDpr
        dot = makeDotSprite(dpr)
        crystal = makeCrystalSprite(dpr)
      }
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      const target = Math.round(Math.min(170, Math.max(34, (w * h) / 9000)))
      while (flakes.length < target) flakes.push(spawn(w, h, true))
      if (flakes.length > target) flakes = flakes.slice(0, target)
    }

    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      const wind = Math.sin(now * 0.00011) * 16 + Math.sin(now * 0.00041) * 7

      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.ph += f.freq * dt
        f.y += f.vy * dt
        f.x += (wind * (0.4 + f.depth * 0.8) + Math.cos(f.ph) * f.amp * f.freq) * dt
        f.rot += f.vr * dt
        if (f.y - f.r * 2 > h) {
          flakes[i] = spawn(w, h, false)
          continue
        }
        if (f.x < -20) f.x += w + 40
        else if (f.x > w + 20) f.x -= w + 40

        ctx.globalAlpha = f.a
        if (f.crystal) {
          const s = f.r * 1.3 // половината от изобразения размер
          const cos = Math.cos(f.rot) * dpr
          const sin = Math.sin(f.rot) * dpr
          ctx.setTransform(cos, sin, -sin, cos, f.x * dpr, f.y * dpr)
          ctx.drawImage(crystal, -s, -s, s * 2, s * 2)
        } else {
          const s = f.r * (SPRITE / 20) // ядрото на спрайта (радиус 10) става с радиус f.r
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.drawImage(dot, f.x - s, f.y - s, s * 2, s * 2)
        }
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }

    const start = () => {
      if (raf || motion.matches) return
      last = 0
      raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    const onMotion = () => (motion.matches ? stop() : start())

    resize()
    start()
    window.addEventListener("resize", resize)
    motion.addEventListener("change", onMotion)
    return () => {
      stop()
      window.removeEventListener("resize", resize)
      motion.removeEventListener("change", onMotion)
    }
  }, [on])

  if (!on) return null
  return <canvas ref={ref} className="xm-snow" aria-hidden="true" />
}

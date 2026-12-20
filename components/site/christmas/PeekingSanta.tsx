"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { useChristmasSeason } from "./useChristmasSeason"

/*
 * Дядо Коледа с пистолет за гориво (картинка от Higgsfield): на всяка страница,
 * 2 секунди след отварянето, се показва от долния десен ъгъл, помахва и след около
 * 6 секунди се скрива, после се връща на всеки 20 секунди. Натиснат ли го, се скрива
 * веднага и до края на посещението не се връща (sessionStorage); същото прави и Esc
 * от клавиатурата. При „намалено движение“ изобщо не се показва.
 */

const OFF_KEY = "xm-santa-off"
const DELAY_MS = 2000 // първата поява след отваряне на страницата
const REPEAT_MS = 20000 // после отново на всеки 20 s (от поява до поява)

type Phase = "down" | "up" | "bye"

function dismissed() {
  try {
    return sessionStorage.getItem(OFF_KEY) === "1"
  } catch {
    return false // частен режим и др.: просто го показваме
  }
}

export default function PeekingSanta() {
  const on = useChristmasSeason()
  const pathname = usePathname()
  const [phase, setPhase] = useState<Phase>("down")
  // Отделно от sessionStorage: ако записът не стане (частен режим), пак да не се връща.
  const off = useRef(false)

  useEffect(() => {
    setPhase("down")
    if (!on || off.current || dismissed() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const show = () => setPhase((p) => (off.current ? p : "up"))
    let every: number | undefined
    const first = window.setTimeout(() => {
      show()
      every = window.setInterval(show, REPEAT_MS)
    }, DELAY_MS)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(every)
    }
  }, [on, pathname])

  const hide = useCallback(() => {
    off.current = true
    setPhase("bye")
    try {
      sessionStorage.setItem(OFF_KEY, "1")
    } catch {
      /* без запомняне: пак ще се скрие сега */
    }
  }, [])

  // Esc го спира от клавиатурата, докато е горе (движещото се съдържание трябва да може да се спре).
  useEffect(() => {
    if (phase !== "up") return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [phase, hide])

  if (!on) return null

  return (
    <div className="xm-santa" data-phase={phase} aria-hidden="true">
      <div className="xm-santa__fig" onAnimationEnd={() => setPhase("down")}>
        <img
          src="/christmas/santa-fuel.webp"
          alt=""
          width={570}
          height={440}
          decoding="async"
          draggable={false}
        />
        <span className="xm-santa__hit" onClick={phase === "up" ? hide : undefined} />
      </div>
    </div>
  )
}

"use client"

import { useEffect, useState } from "react"

/** Коледният сезон: от 15 декември до 7 януари (Ивановден) включително, всяка година. */
export function isChristmasSeason(d: Date) {
  const m = d.getMonth()
  const day = d.getDate()
  return (m === 11 && day >= 15) || (m === 0 && day <= 7)
}

/**
 * true само в браузъра и само през сезона. На сървъра винаги е false, затова
 * украсата не влиза в статичния HTML и няма разминаване при хидратация.
 * ?xmas=1 / ?xmas=0 в адреса я включва или изключва ръчно (за преглед извън сезона).
 */
export function useChristmasSeason() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const force = new URLSearchParams(window.location.search).get("xmas")
    setOn(force === "1" ? true : force === "0" ? false : isChristmasSeason(new Date()))
  }, [])
  return on
}

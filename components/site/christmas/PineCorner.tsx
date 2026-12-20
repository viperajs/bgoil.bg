"use client"

import { useChristmasSeason } from "./useChristmasSeason"

/*
 * Елхова клонка с играчки и панделка за ъгъла на снимка или видео (картинки от Higgsfield).
 * Слага се вътре в елемент с position: relative; рисувана е за горния ляв ъгъл,
 * а за горния десен CSS я обръща огледално. Само украса: не пречи на кликовете.
 */
export default function PineCorner({ pic, corner }: { pic: "a" | "b"; corner: "tl" | "tr" }) {
  const on = useChristmasSeason()
  if (!on) return null

  return (
    <img
      className={`xm-corner xm-corner--${corner}`}
      src={`/christmas/pine-corner-${pic}.webp`}
      alt=""
      aria-hidden="true"
      width={600}
      height={450}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  )
}

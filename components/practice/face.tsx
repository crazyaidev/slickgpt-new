import type { ReactNode } from "react"

import type { Scene } from "@/lib/practice/rules"
import { cn } from "@/lib/utils"

export type Mood = "calm" | "happy" | "unsure" | "hurt" | "kind"

/** What somebody looks like after a chat that ended this way. */
export const MOOD_AFTER: Record<Scene, Mood> = {
  warm: "happy",
  fine: "calm",
  gave: "happy",
  promised: "happy",
  rude: "hurt",
  cool: "unsure",
  serious: "kind",
}

type Hair = "bun" | "bob" | "short" | "curly" | "buzz" | "long" | "messy"

interface Look {
  background: string
  skin: string
  hair: Hair
  hairColor: string
  shirt: string
  extra?: "glasses" | "beard" | "headphones" | "flower" | "earrings"
}

const LOOKS: Record<string, Look> = {
  josie: { background: "var(--coral)", skin: "#f4cba8", hair: "bun", hairColor: "#a8452a", shirt: "var(--mint)", extra: "earrings" },
  cleo: { background: "var(--sun)", skin: "#f4cba8", hair: "bob", hairColor: "#a8452a", shirt: "var(--grape)" },
  dan: { background: "var(--sky)", skin: "#e8b58c", hair: "short", hairColor: "#4a3225", shirt: "var(--sun)" },
  sam: { background: "var(--mint)", skin: "#9a6544", hair: "curly", hairColor: "#2a1d18", shirt: "var(--coral)", extra: "glasses" },
  luis: { background: "var(--grape)", skin: "#cf9468", hair: "buzz", hairColor: "#2b1c16", shirt: "var(--mint)", extra: "beard" },
  ellen: { background: "var(--mint)", skin: "#f2c9a4", hair: "long", hairColor: "#dba23c", shirt: "var(--sky)" },
  grace: { background: "var(--grape)", skin: "#8c5b3b", hair: "bun", hairColor: "#201612", shirt: "var(--sun)", extra: "earrings" },
  theo: { background: "var(--sun)", skin: "#eebf99", hair: "messy", hairColor: "#7b5230", shirt: "var(--sky)", extra: "headphones" },
  nora: { background: "var(--sky)", skin: "#f5d3ba", hair: "bob", hairColor: "#a9afb8", shirt: "var(--coral)", extra: "glasses" },
  omar: { background: "var(--coral)", skin: "#b97f55", hair: "short", hairColor: "#251a15", shirt: "var(--sky)", extra: "beard" },
  mia: { background: "var(--mint)", skin: "#f3cfa4", hair: "long", hairColor: "#262331", shirt: "var(--coral)", extra: "flower" },
}

/** Behind the head. */
const HAIR_BACK: Partial<Record<Hair, ReactNode>> = {
  bun: <circle cx="32" cy="11" r="7.500" />,
  bob: <path d="M16 45c-4-21 3-32 16-32s20 11 16 32c-9 4-23 4-32 0z" />,
  long: <path d="M14 58c-3-28 2-45 18-45s21 17 18 45z" />,
}

/** In front of it. */
const HAIR: Record<Hair, ReactNode> = {
  bun: <path d="M18.500 32c-2-12 4-18 13.500-18s15.500 6 13.500 18c-2-6-6-9-9-10-4 3-12 4-18 10z" />,
  bob: <path d="M18.500 32c0-11 5-16 13.500-16s13.500 5 13.500 16c-4-5-8-7-13.500-7s-9.500 2-13.500 7z" />,
  short: <path d="M18.500 31c-3-12 3-18 14-18 10 0 15 6 13 18-1-4-2-6-4-8-6 2-14 1-19 0-2 2-3 4-4 8z" />,
  curly: (
    <path d="M18 31c-4-2-4-7-1-9-1-5 4-8 7-7 2-5 9-5 11-1 4-2 9 1 9 6 4 2 4 8 1 11-1-3-2-5-4-7-6 2-13 2-19 0-2 2-3 4-4 7z" />
  ),
  buzz: <path d="M19 28c0-9 5-13 13-13s13 4 13 13c-3-4-7-6-13-6s-10 2-13 6z" />,
  long: <path d="M18.500 33c-1-11 4-17 13.500-17s14.500 6 13.500 17c-5-2-9-5-11-9-3 4-9 7-16 9z" />,
  messy: <path d="M18.500 31l-2-9 5 0 0-7 6 3 4-6 5 6 6-3 0 7 5 1-2 8c-1-4-3-6-5-7-6 2-12 2-17 0-2 1-4 3-5 7z" />,
}

const EYES = {
  open: (
    <g fill="var(--ink)" stroke="none">
      <circle cx="26.500" cy="33" r="2.300" />
      <circle cx="37.500" cy="33" r="2.300" />
    </g>
  ),
  closed: <path d="M23.500 34c1-3.200 5-3.200 6 0M34.500 34c1-3.200 5-3.200 6 0" />,
}

const FACES: Record<Mood, ReactNode> = {
  calm: (
    <>
      {EYES.open}
      <path d="M28 41c2 1.800 6 1.800 8 0" />
    </>
  ),
  happy: (
    <>
      {EYES.closed}
      <path d="M26.500 39.500h11c0 6-11 6-11 0z" fill="#fff" />
    </>
  ),
  unsure: (
    <>
      {EYES.open}
      <path d="M23.500 28.500h5.500M35 26c2-1.500 4-1.500 5.500 0M28.500 42.500l7-1.500" />
    </>
  ),
  hurt: (
    <>
      {EYES.open}
      <path d="M23 27l6 2.500M41 27l-6 2.500M28 43c2-2.500 6-2.500 8 0" />
    </>
  ),
  kind: (
    <>
      {EYES.closed}
      <path d="M28.500 41.500c2 1.200 5 1.200 7 0" />
    </>
  ),
}

interface FaceProps {
  /** A client's id, or the first name of one of their friends. */
  who: string
  mood?: Mood
  className?: string
}

/** Somebody from the English practice. Only decoration: the name always stands next to it. */
export function Face({ who, mood = "calm", className }: FaceProps) {
  const { background, skin, hair, hairColor, shirt, extra } = LOOKS[who.toLowerCase()] ?? LOOKS.dan

  return (
    <svg viewBox="0 0 64 64" className={cn("size-11 shrink-0 overflow-hidden rounded-full", className)} aria-hidden>
      <rect width="64" height="64" fill={background} />
      <g stroke="var(--ink)" strokeWidth="2.300" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <g fill={hairColor}>{HAIR_BACK[hair]}</g>
        <path d="M9 67c0-15 9-17 16-18l7 4 7-4c7 1 16 3 16 18z" fill={shirt} />
        <path d="M27 44v6c2 3.500 8 3.500 10 0v-6z" fill={skin} />
        <g fill={skin}>
          <circle cx="18.500" cy="34" r="3" />
          <circle cx="45.500" cy="34" r="3" />
          <path d="M19 29c0-8 5-12 13-12s13 4 13 12v5c0 8-6 13.500-13 13.500S19 42 19 34z" />
        </g>
        {extra === "beard" ? (
          <path
            d="M19 34c1 3 3 4 5.500 4 3 0 4.500-1.500 7.500-1.500s4.500 1.500 7.500 1.500c2.500 0 4.500-1 5.500-4 0 9-6 13.500-13 13.500S19 43 19 34z"
            fill={hairColor}
            stroke="none"
          />
        ) : null}
        <g fill={hairColor}>{HAIR[hair]}</g>
        <g stroke={extra === "beard" ? "var(--ink)" : undefined}>{FACES[mood]}</g>
        {extra === "beard" && mood !== "happy" ? <path d="M28.500 42h7" stroke={skin} /> : null}
        {extra === "glasses" ? <path d="M21.500 33a5 5 0 1 0 10 0a5 5 0 1 0-10 0M32.500 33a5 5 0 1 0 10 0a5 5 0 1 0-10 0M31.500 32.500h1" /> : null}
        {extra === "earrings" ? (
          <g fill="var(--sun)" strokeWidth="1.500">
            <circle cx="18" cy="40.500" r="2.200" />
            <circle cx="46" cy="40.500" r="2.200" />
          </g>
        ) : null}
        {extra === "headphones" ? (
          <g fill="var(--grape)">
            <path d="M17 32C15 6 49 6 47 32" fill="none" strokeWidth="3" />
            <rect x="13.500" y="29" width="6.500" height="11" rx="3" />
            <rect x="44" y="29" width="6.500" height="11" rx="3" />
          </g>
        ) : null}
        {extra === "flower" ? (
          <g strokeWidth="1.500">
            <path d="M44 15c3-3 6 0 4 3 4 0 4 5 0 5 2 3-2 6-4 3-2 3-6 0-4-3-4 0-4-5 0-5-2-3 1-6 4-3z" fill="var(--coral)" />
            <circle cx="44" cy="20.500" r="1.800" fill="var(--sun)" />
          </g>
        ) : null}
      </g>
    </svg>
  )
}

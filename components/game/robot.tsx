import { cn } from "@/lib/utils"

const FILLS = ["var(--sky)", "var(--coral)", "var(--mint)", "var(--grape)", "var(--sun)"]

/** The same text always gives the same number, so every assistant keeps its face. */
const toNumber = (text: string) => [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7)

const ANTENNAS = [
  <g key="ball">
    <path d="M32 14V7" />
    <circle cx="32" cy="6" r="3" fill="var(--sun)" />
  </g>,
  <g key="two">
    <path d="M22 14l-4-7M42 14l4-7" />
    <circle cx="17" cy="6" r="2.5" fill="var(--sun)" />
    <circle cx="47" cy="6" r="2.5" fill="var(--sun)" />
  </g>,
  <path key="spring" d="M32 14l-3-2 6-2-6-2 6-2-3-2" fill="none" />,
  <path key="cap" d="M20 14c2-8 22-8 24 0z" fill="var(--sun)" />,
]

const EYES = [
  <g key="round" fill="var(--ink)" stroke="none">
    <circle cx="25" cy="30.5" r="3.5" />
    <circle cx="39" cy="30.5" r="3.5" />
  </g>,
  <path key="happy" d="M21 32c1-4 7-4 8 0M35 32c1-4 7-4 8 0" fill="none" />,
  <g key="square" fill="var(--ink)" stroke="none">
    <rect x="21.5" y="27" width="7" height="7" rx="2" />
    <rect x="35.5" y="27" width="7" height="7" rx="2" />
  </g>,
  <g key="wink">
    <circle cx="25" cy="30.5" r="3.5" fill="var(--ink)" stroke="none" />
    <path d="M35.5 31h7" />
  </g>,
]

const MOUTHS = [
  <path key="smile" d="M26 42c3 3.5 9 3.5 12 0" fill="none" />,
  <path key="grin" d="M25 41h14c0 6-14 6-14 0z" fill="#fff" />,
  <path key="line" d="M27 43h10" fill="none" />,
  <path key="grille" d="M25 41h14v4H25zM29.7 41v4M34.3 41v4" fill="#fff" />,
]

interface RobotProps {
  /** The assistant's id. It decides what the robot looks like. */
  seed: string
  className?: string
}

/** The face of an assistant. */
export function Robot({ seed, className }: RobotProps) {
  const number = toNumber(seed)
  const pick = <T,>(list: T[], step: number) => list[Math.floor(number / step) % list.length]
  const background = number % FILLS.length
  // One to four steps further, so it never has the color of the background.
  const head = (background + 1 + (Math.floor(number / 5) % (FILLS.length - 1))) % FILLS.length

  return (
    <svg viewBox="0 0 64 64" className={cn("size-11 shrink-0 overflow-hidden rounded-[28%]", className)} aria-hidden>
      <rect width="64" height="64" fill={FILLS[background]} />
      <g stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 66c0-14 36-14 36 0z" fill="#fff" />
        {pick(ANTENNAS, 20)}
        <path d="M11 28v8M53 28v8" />
        <rect x="14" y="14" width="36" height="36" rx="11" fill={FILLS[head]} />
        <rect x="18.5" y="23" width="27" height="15" rx="7.5" fill="#fff" />
        {pick(EYES, 80)}
        {pick(MOUTHS, 320)}
      </g>
    </svg>
  )
}

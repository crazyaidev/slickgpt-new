import { createPortal } from "react-dom"

const COLORS = ["var(--sun)", "var(--mint)", "var(--sky)", "var(--coral)", "var(--grape)"]
const PIECES = 36

/** Looks random, but is the same every time. */
const mix = (index: number, step: number) => ((index * step) % PIECES) / PIECES

/** A short shower of paper for a chat that went well. It covers the whole screen, not only the card it belongs to. */
export const Confetti = () =>
  createPortal(
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden motion-reduce:hidden" aria-hidden>
      {Array.from({ length: PIECES }, (_, index) => (
        <span
          key={index}
          className="absolute top-0 rounded-[3px]"
          style={
            {
              left: `${mix(index, 11) * 100}%`,
              width: 8 + mix(index, 7) * 8,
              height: 12 + mix(index, 5) * 8,
              background: COLORS[index % COLORS.length],
              animation: `confetti ${2.2 + mix(index, 13) * 1.6}s ${mix(index, 17) * 0.6}s ease-in both`,
              "--drift": `${mix(index, 19) * 240 - 120}px`,
              "--spin": `${mix(index, 23) * 1440 - 720}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>,
    document.body,
  )

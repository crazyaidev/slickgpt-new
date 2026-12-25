import { useEffect } from "react"
import { useTheme } from "next-themes"

function show(isDark: boolean) {
  const { classList, style } = document.documentElement
  classList.toggle("dark", isDark)
  // For what the browser draws by itself, such as scrollbars.
  style.colorScheme = isDark ? "dark" : "light"
}

/** Day turns to night, or the other way round, for as long as this screen is open. */
export function useInvertedColors() {
  const isDark = useTheme().resolvedTheme === "dark"

  useEffect(() => {
    show(!isDark)
    return () => show(isDark)
  }, [isDark])
}

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/** After "Back", the browser shows a page as it was when it was opened. With this, it asks the server again. */
export function useFreshAfterBack() {
  const router = useRouter()

  useEffect(() => () => router.refresh(), [router])
}

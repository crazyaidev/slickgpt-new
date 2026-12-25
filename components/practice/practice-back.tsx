import Link from "next/link"
import { Map } from "lucide-react"

import { Button } from "@/components/ui/button"

export const PracticeBack = () => (
  <Button variant="outline" asChild>
    <Link href="/practice">
      <Map />
      Map
    </Link>
  </Button>
)

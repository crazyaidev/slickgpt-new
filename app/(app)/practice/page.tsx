import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PracticeHome } from "@/components/practice/home"
import { ACCOUNTS } from "@/lib/accounts"
import { openPractice } from "@/lib/practice/server"

export const metadata: Metadata = { title: "English practice" }

export default async function PracticePage() {
  if (!ACCOUNTS) notFound()

  return <PracticeHome overview={(await openPractice()).overview} />
}

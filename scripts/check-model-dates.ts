// Fails if OpenAI has announced to switch off a model that this app uses. A GitHub job runs it once a month.
import { CHAT_MODELS } from "../lib/ai/models"

const PAGE = "https://developers.openai.com/api/docs/deprecations.md"

async function main() {
  const response = await fetch(PAGE)
  if (!response.ok) throw new Error(`${PAGE} answered with error ${response.status}.`)

  const rows = (await response.text())
    .split("\n")
    .filter((line) => line.startsWith("| **"))
    .map((line) => line.split("|").map((cell) => cell.trim()))

  if (rows.length === 0) throw new Error(`${PAGE} looks different now. Please check it yourself, then fix this script.`)

  // Only the second column. The current names are on that page too, as replacements for old ones.
  const problems = rows.flatMap(([, date, affected]) => {
    const names = affected.match(/[^`]+(?=`)/g) ?? []

    return CHAT_MODELS.filter(({ id }) => names.some((name) => name === id || name.startsWith(`${id}-20`))).map(
      ({ id }) => `${id} will be switched off on ${date.replaceAll("*", "")}.`,
    )
  })

  if (problems.length > 0) throw new Error(`${problems.join("\n")}\nPlease change lib/ai/models.ts before that. ${PAGE}`)

  console.log(`None of ${rows.length} announcements is about ${CHAT_MODELS.map(({ id }) => id).join(", ")}.`)
}

main().catch((error: Error) => {
  console.error(error.message)
  process.exitCode = 1
})

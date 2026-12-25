// Lets Node run the app's TypeScript files directly: it adds the missing ".ts", understands "@/" and reads .json files.
import { existsSync, readFileSync } from "node:fs"
import { registerHooks } from "node:module"
import { fileURLToPath } from "node:url"

const root = new URL("../", import.meta.url)
const isOurs = (url) => url?.startsWith(root.href) && !url.includes("/node_modules/")

const findFile = (specifier, parent) => {
  const url = specifier.startsWith("@/") ? new URL(specifier.slice(2), root) : new URL(specifier, parent)

  return [".ts", ".tsx", "/index.ts", ""].map((ending) => url.href + ending).find((href) => existsSync(fileURLToPath(href)))
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    const isOurFile = /^(@|\.\.?)\//.test(specifier) && isOurs(context.parentURL)
    const result = nextResolve((isOurFile && findFile(specifier, context.parentURL)) || specifier, context)

    return isOurs(result.url) && result.url.endsWith(".ts") ? { ...result, format: "module-typescript" } : result
  },
  load(url, context, nextLoad) {
    return isOurs(url) && url.endsWith(".json")
      ? { format: "module", shortCircuit: true, source: `export default ${readFileSync(fileURLToPath(url), "utf8")}` }
      : nextLoad(url, context)
  },
})

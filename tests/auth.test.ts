import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { mock, test } from "node:test"

import { CODE_LENGTH, PASSWORD_LENGTH, safePath } from "../lib/auth"
import { describe, PlainError } from "../lib/errors"

test("a link can't send people to another website after they sign in", () => {
  for (const path of ["/", "/chat", "/agents/1/edit?tab=2#top"]) assert.equal(safePath(path), path)

  // Browsers ignore tabs and line breaks in addresses, and read \ as /.
  const foreign = ["https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", "/\n\\evil.test", "\\\\evil.test"]
  for (const path of [...foreign, "javascript:alert(1)", "chat", "", undefined, ["/chat"]]) {
    assert.equal(safePath(path), "/", JSON.stringify(path))
  }
})

test("the settings for Supabase fit the sign-in forms", () => {
  const settings = readFileSync(new URL("../supabase/config.toml", import.meta.url), "utf8").split("\n")

  assert.ok(settings.includes(`minimum_password_length = ${PASSWORD_LENGTH}`))
  assert.ok(settings.includes(`otp_length = ${CODE_LENGTH}`))
})

test("errors are described in plain words, and unknown ones are only logged", () => {
  assert.match(describe({ code: "invalid_credentials", message: "Invalid login credentials" }), /password is wrong/)
  assert.match(describe({ message: "blocked" }), /blocked/)
  assert.match(describe(new TypeError("Failed to fetch")), /no connection/)
  assert.equal(describe(new PlainError("As it is.")), "As it is.")

  const log = mock.method(console, "error", () => {})
  assert.doesNotMatch(describe({ code: "42P01", message: 'relation "secrets" does not exist' }), /secrets/)
  assert.equal(log.mock.callCount(), 1)
  log.mock.restore()
})

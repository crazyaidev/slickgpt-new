// A tiny database in memory that understands the few questions lib/practice/sessions.ts asks. The access rules and the
// real tables are tested in database.test.ts.
import { randomUUID } from "node:crypto"

import type { Supabase } from "../lib/supabase/server"

type Row = Record<string, unknown>

const DEFAULTS: Record<string, () => Row> = {
  practice_sessions: () => ({
    id: randomUUID(),
    status: "active",
    opening: "first",
    draft: null,
    hunch: null,
    ending: null,
    gave_away: false,
    bad_promise: false,
    worked: false,
    hints_used: 0,
    line_id: null,
    rewrite: null,
    remembers: {},
    flip: null,
    versions: {},
    local_day: null,
    started_at: new Date().toISOString(),
    finished_at: null,
  }),
  practice_lines: () => ({
    id: randomUUID(),
    fits: "anyone",
    before: null,
    status: "active",
    step: 0,
    misses: 0,
    due_at: new Date().toISOString(),
    worked_with: [],
    first_worked_at: null,
    used_for_real: 0,
  }),
}

/** Columns that can't be the same in two rows. */
const UNIQUE: Record<string, (row: Row) => string | undefined> = {
  practice_turns: (row) => [row.session_id, row.take, row.turn].join(),
  practice_sessions: (row) => (row.status === "active" ? String(row.episode_id) : undefined),
  practice_lines: (row) => String(row.text).toLowerCase(),
}

export function fakeSupabase(tables: Record<string, Row[]> = {}) {
  const rowsOf = (table: string) => (tables[table] ??= [])

  const from = (table: string) => {
    const filters: Array<(row: Row) => boolean> = []
    let sorting: Array<(a: Row, b: Row) => number> = []
    let most = Infinity
    let first = 0
    let counts = false
    let action: "select" | "insert" | "update" | "delete" = "select"
    let written: Row = {}

    const withTurns = (row: Row) =>
      table === "practice_sessions"
        ? { ...row, practice_turns: rowsOf("practice_turns").filter((turn) => turn.session_id === row.id) }
        : { ...row }

    const run = () => {
      const rows = rowsOf(table)

      if (action === "insert") {
        const row = { ...DEFAULTS[table]?.(), ...Object.fromEntries(Object.entries(written).filter(([, value]) => value !== undefined)) }
        const key = UNIQUE[table]?.(row)
        if (key !== undefined && rows.some((other) => UNIQUE[table](other) === key)) {
          return { data: null, error: { code: "23505", message: "duplicate key" }, count: null }
        }
        rows.push(row)
        return { data: [withTurns(row)], error: null, count: null }
      }

      const found = rows.filter((row) => filters.every((fits) => fits(row)))
      if (action === "update") for (const row of found) Object.assign(row, structuredClone(written))
      if (action === "delete") tables[table] = rows.filter((row) => !found.includes(row))

      const sorted = [...found].sort((a, b) => sorting.reduce((result, compare) => result || compare(a, b), 0))
      return { data: sorted.slice(first, first + most).map(withTurns), error: null, count: counts ? found.length : null }
    }

    const one = (needed: boolean) => {
      const { data, error } = run()
      if (error) return { data: null, error }
      return data?.length ? { data: data[0], error: null } : { data: null, error: needed ? { message: "no rows" } : null }
    }

    const query = {
      select: (_columns?: string, options?: { count?: string }) => ((counts = !!options?.count), query),
      insert: (row: Row) => ((action = "insert"), (written = row), query),
      update: (changes: Row) => ((action = "update"), (written = changes), query),
      delete: () => ((action = "delete"), query),
      eq: (column: string, value: unknown) => (filters.push((row) => row[column] === value), query),
      is: (column: string, value: null) => (filters.push((row) => row[column] === value), query),
      neq: (column: string, value: unknown) => (filters.push((row) => row[column] !== value), query),
      in: (column: string, values: unknown[]) => (filters.push((row) => values.includes(row[column])), query),
      lte: (column: string, value: string) => (filters.push((row) => String(row[column]) <= value), query),
      order: (column: string) => ((sorting = [...sorting, (a, b) => String(a[column]).localeCompare(String(b[column]))]), query),
      limit: (count: number) => ((most = count), query),
      range: (start: number, end: number) => ((first = start), (most = end - start + 1), query),
      single: async () => one(true),
      maybeSingle: async () => one(false),
      then: (resolve: (result: unknown) => unknown) => Promise.resolve(run()).then(resolve),
    }

    return query
  }

  return { supabase: { from } as unknown as Supabase, tables }
}

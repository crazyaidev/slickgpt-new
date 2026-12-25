// Runs the scripts in supabase/migrations in a small Postgres inside Node, and tries what people must not be able to do.
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { after, before, test } from "node:test"

import { PGlite } from "@electric-sql/pglite"

const ANA = "11111111-1111-4111-8111-111111111111"
const BEN = "22222222-2222-4222-8222-222222222222"
const AGENT = "aaaaaaaa-0000-4000-8000-000000000001"
const id = (number: number) => `eeeeeeee-0000-4000-8000-${String(number).padStart(12, "0")}`

/** What is there before our scripts run. As in older projects, new tables are open to everyone by default. */
const SUPABASE = `
  create role anon nologin noinherit;
  create role authenticated nologin noinherit;
  create role service_role nologin noinherit bypassrls;
  create role authenticator nologin noinherit;
  create role supabase_auth_admin nologin noinherit;
  create schema auth;
  create table auth.users (
    id uuid primary key, email text unique, raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}',
    created_at timestamptz default now(), last_sign_in_at timestamptz, banned_until timestamptz
  );
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role, supabase_auth_admin;
  alter table auth.users owner to supabase_auth_admin;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`

type Role = "anon" | "authenticated" | "service_role" | "supabase_auth_admin"
type Row = Record<string, unknown>

const db = new PGlite()

/** Asks like Supabase does: in a transaction of its own, as whoever is asking. */
const as = (role: Role, user: string) => async (sql: string, values: unknown[] = []) =>
  db.transaction(async (transaction) => {
    await transaction.query("select set_config('request.jwt.claim.sub', $1, true)", [user])
    await transaction.exec(`set local role ${role}`)
    const { rows, affectedRows } = await transaction.query<Row>(sql, values)
    return Object.assign(rows, { changed: affectedRows })
  })

const ana = as("authenticated", ANA)
const ben = as("authenticated", BEN)
const visitor = as("anon", "")
const server = as("service_role", "")
const signInService = as("supabase_auth_admin", "")

const addAccount = (user: string, name: string) =>
  signInService("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
    user,
    `${name.toLowerCase()}@example.com`,
    { display_name: name },
  ])

const createChat = async (chat: object, messages: object[], who = ana) =>
  (await who("select create_chat($1, $2) as created", [chat, JSON.stringify(messages)]))[0].created

interface Place {
  /** This message and everything after it goes. */
  replaces?: string
  /** The last message this person sees. */
  last?: string
  answers?: string
  who?: typeof ana
}

const addMessage = async (chat: string, message: object, { replaces, last, answers, who = ana }: Place = {}) =>
  (
    await who("select add_message($1, $2, $3, $4, $5) as position", [
      chat,
      message,
      replaces ?? null,
      last ?? null,
      answers ?? null,
    ])
  )[0].position

const texts = async (chat: string) =>
  (await db.query<Row>("select position, content from messages where chat_id = $1 order by position", [chat])).rows.map(
    ({ position, content }) => `${position} ${content}`,
  )

before(async () => {
  await db.exec(SUPABASE)
  const folder = new URL("../supabase/migrations/", import.meta.url)
  for (const file of readdirSync(folder).sort()) await db.exec(readFileSync(new URL(file, folder), "utf8"))

  await addAccount(ANA, "Ana")
  await addAccount(BEN, "Ben")
  await ana("insert into agents (id, name, model, system_prompt) values ($1, 'Helper', 'gpt-6-luna', 'Help.')", [AGENT])
})

after(() => db.close())

test("who may do what. If this fails after a new script, check that its tables and functions are closed", async () => {
  const { rows } = await db.query<Row>(`
    select c.relname as name, r.role, string_agg(p.privilege, ' ' order by p.privilege) as may
      from pg_class c
     cross join (values ('anon'), ('authenticated')) r (role)
     cross join (values ('delete'), ('insert'), ('select'), ('update')) p (privilege)
     where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
       and case when p.privilege = 'delete' then has_table_privilege(r.role, c.oid, 'delete')
                else has_any_column_privilege(r.role, c.oid, p.privilege) end
     group by 1, 2 order by 1, 2`)

  const everything = "delete insert select update"
  assert.deepEqual(Object.fromEntries(rows.map(({ name, role, may }) => [`${name} ${role}`, may])), {
    "agents authenticated": everything,
    "ai_usage authenticated": "select",
    "chat_sessions authenticated": everything,
    "documents authenticated": "delete insert select",
    "knowledge_bases authenticated": everything,
    "messages authenticated": everything,
    "practice_lines authenticated": everything,
    "practice_profiles authenticated": everything,
    "practice_reports authenticated": "delete insert select",
    "practice_sessions authenticated": everything,
    "practice_turns authenticated": everything,
    "profiles authenticated": "select update",
  })

  const open = await db.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")
  assert.deepEqual(open.rows, [], "row-level security has to be on everywhere")

  const functions = await db.query<Row>(`
    select r.role, string_agg(p.proname, ' ' order by p.proname) as may
      from pg_proc p cross join (values ('anon'), ('authenticated')) r (role)
     where p.pronamespace = 'public'::regnamespace and has_function_privilege(r.role, p.oid, 'execute')
     group by 1 order by 1`)
  assert.deepEqual(functions.rows, [
    { role: "anon", may: "refuse_blocked" },
    { role: "authenticated", may: "add_message create_chat cut_chat lock_account refuse_blocked search_chats" },
  ])
})

test("people see and change only their own rows", async () => {
  const chat = id(1)
  await createChat({ id: chat, agent_id: AGENT }, [{ id: id(3), role: "user", content: "secret" }])

  for (const table of ["agents", "chat_sessions", "messages"]) assert.equal((await ben(`select 1 from ${table}`)).length, 0)
  assert.deepEqual((await ben("select display_name from profiles")).map((row) => row.display_name), ["Ben"])
  assert.equal((await ben("update agents set name = 'x'")).changed, 0)
  assert.equal((await ben("delete from messages")).changed, 0)
  assert.equal((await ben("select * from search_chats($1, 'secret')", [AGENT])).length, 0)

  await assert.rejects(ben("insert into agents (user_id, name, model, system_prompt) values ($1, 'x', 'x', 'x')", [ANA]), /row-level security/)
  await assert.rejects(ben("insert into messages (chat_id, position, role) values ($1, 9, 'user')", [chat]), /foreign key/)
  await assert.rejects(createChat({ id: id(2), agent_id: AGENT }, [], ben), /foreign key/)
  await assert.rejects(addMessage(chat, { role: "user", content: "x" }, { who: ben }), /chat not found/)
  await assert.rejects(ben("select cut_chat($1, $2, $2)", [chat, id(3)]), /chat has changed/)
  await assert.rejects(visitor("select 1 from messages"), /permission denied/)
  assert.deepEqual(await texts(chat), ["0 secret"])
})

test("a chat keeps its order, whatever is deleted, edited or sent twice", async () => {
  const chat = id(10)
  const old = { id: chat, agent_id: AGENT, title: "Old", updated_at: "2026-01-02" }
  const messages = [
    { id: id(11), role: "user", content: "one", created_at: "2026-01-01" },
    { id: id(12), role: "assistant", content: "two", created_at: "2026-01-01" },
    { id: id(13), role: "user", content: "three", created_at: "2026-01-01" },
  ]
  assert.equal(await createChat(old, messages), true)
  assert.equal(await createChat(old, messages), false, "moving it twice changes nothing")

  await ana("delete from messages where id = $1", [id(12)])
  assert.equal(await addMessage(chat, { id: id(14), role: "user", content: "four" }), 4)
  await assert.rejects(addMessage(chat, { id: id(14), role: "user", content: "four" }), /duplicate key/)
  assert.deepEqual(await texts(chat), ["0 one", "2 three", "4 four"], "place 3 waits for the answer to three")

  await addMessage(chat, { id: id(15), role: "user", content: "new three" }, { replaces: id(13), last: id(14) })
  assert.deepEqual(await texts(chat), ["0 one", "2 new three"])
  const edit = { replaces: id(11), last: id(15) }
  await assert.rejects(addMessage(chat, { role: "robot", content: "x" }, edit), /check constraint/)
  await assert.rejects(addMessage(chat, { role: "user" }, edit), /not-null/)
  assert.deepEqual(await texts(chat), ["0 one", "2 new three"], "a refused edit deletes nothing")

  assert.equal((await ana("select message_count from chat_sessions where id = $1", [chat]))[0].message_count, 2)
})

test("an answer goes right behind its question, and nowhere if the question is gone", async () => {
  const chat = id(20)
  await createChat({ id: chat, agent_id: AGENT }, [{ id: id(21), role: "user", content: "question" }])
  await addMessage(chat, { id: id(22), role: "user", content: "edited" }, { replaces: id(21), last: id(21) })
  await addMessage(chat, { id: id(23), role: "user", content: "from the phone" })

  assert.equal(await addMessage(chat, { role: "assistant", content: "too late" }, { answers: id(21) }), null)
  await addMessage(chat, { role: "assistant", content: "second" }, { answers: id(23) })
  await addMessage(chat, { role: "assistant", content: "first", cut_off: true }, { answers: id(22) })
  assert.deepEqual(await texts(chat), ["0 edited", "1 first", "2 from the phone", "3 second"])
  assert.deepEqual((await ana("select cut_off from messages where chat_id = $1 order by position", [chat])).map((row) => row.cut_off), [false, true, false, false])
  assert.equal(await addMessage(chat, { role: "user", content: "next" }), 4)
})

test("nobody deletes messages they haven't seen, because the chat went on on another device", async () => {
  const chat = id(50)
  await createChat({ id: chat, agent_id: AGENT }, [
    { id: id(51), role: "user", content: "question" },
    { id: id(52), role: "assistant", content: "answer" },
  ])
  await addMessage(chat, { id: id(53), role: "user", content: "from the phone" })
  const all = ["0 question", "1 answer", "2 from the phone"]
  const cut = (from: string, last: string | null) => ana("select cut_chat($1, $2, $3)", [chat, from, last])

  for (const last of [id(52), undefined]) {
    await assert.rejects(addMessage(chat, { role: "user", content: "edited" }, { replaces: id(51), last }), /chat has changed/)
    await assert.rejects(cut(id(51), last ?? null), /chat has changed/)
  }
  await assert.rejects(cut(id(99), id(53)), /chat has changed/, "a message that is gone")
  assert.deepEqual(await texts(chat), all)

  await cut(id(53), id(53))
  assert.deepEqual(await texts(chat), all.slice(0, 2))
})

test("the search takes % and _ as they are", async () => {
  const chat = id(30)
  await createChat({ id: chat, agent_id: AGENT }, [{ role: "user", content: "100% ready_now" }])
  const find = async (text: string) => (await ana("select * from search_chats($1, $2)", [AGENT, text])).length

  assert.equal(await find("100% READY_now"), 1)
  assert.equal(await find("readyXnow"), 0)
})

test("the AI budget: reserved first, then only the real cost counts, once", async () => {
  const reserve = async (micros: number, user = ANA) => (await server("select ai_reserve($1, $2, 'chat') as call", [user, micros]))[0].call
  const settle = (call: unknown, cost: number) => server("select ai_settle($1, $2)", [call, cost])
  const used = async () => Number((await ana("select micros from ai_usage"))[0]?.micros ?? 0)

  const call = await reserve(1_500_000)
  assert.ok(call)
  assert.equal(await reserve(600_000), null, "two dollars are not enough for both")
  await settle(call, 40_000)
  await settle(call, 0)
  assert.equal(await used(), 40_000)

  await settle(await reserve(2_000), 250_000)
  assert.equal(await used(), 290_000, "more than reserved counts in full")
  assert.equal(await reserve(0), null)
  assert.equal(await reserve(-5), null)
  assert.equal(await reserve(1, id(99)), null, "no such account")
  assert.equal((await ben("select 1 from ai_usage")).length, 0)

  await settle(await reserve(5_000), 0)
  assert.deepEqual((await server("select cost from ai_calls order by cost")).map(({ cost }) => cost), [40_000, 250_000], "what cost nothing leaves no row")

  for (const cheat of ["update profiles set ai_allowance_cents = 9999", "update ai_usage set micros = 0", "select 1 from ai_calls", "update profiles set practice_early = true"]) {
    await assert.rejects(ana(cheat), /permission denied/, cheat)
  }
})

test("a blocked account can't do anything, and gets everything back later", async () => {
  await db.query("update auth.users set banned_until = now() + interval '1 year' where id = $1", [BEN])
  await assert.rejects(ben("select refuse_blocked()"), /blocked/)
  await ana("select refuse_blocked()")
  assert.equal((await server("select ai_reserve($1, 1, 'chat') as call", [BEN]))[0].call, null)

  await db.query("update auth.users set banned_until = null where id = $1", [BEN])
  await ben("select refuse_blocked()")
  assert.ok((await server("select ai_reserve($1, 1, 'chat') as call", [BEN]))[0].call)

  const settings = await db.query<Row>("select rolconfig from pg_roles where rolname = 'authenticator'")
  assert.deepEqual(settings.rows[0].rolconfig, ["pgrst.db_pre_request=public.refuse_blocked"], "Supabase has to run that check")
})

test("nobody can fill the disk", async () => {
  const add = (letters: number) => ben("insert into documents (source, source_type, content) values ('x', 'file', repeat('a', $1))", [letters])

  await assert.rejects(add(5_100_000), /too_long/)
  for (let i = 0; i < 5; i++) await add(4_900_000)
  await assert.rejects(add(900_000), /daily_write_limit/)

  assert.equal((await ben("delete from documents")).changed, 5, "deleting still works")
  await ana("insert into documents (source, source_type, content) values ('x', 'file', 'mine')")
})

test("the practice tables take a message once, and a report can't be judged by its author", async () => {
  const session = id(40)
  const turn = () =>
    ana(
      "insert into practice_turns (session_id, turn, learner, client, labels) values ($1, 1, 'hey', '[]', '{}')",
      [session],
    )
  await ana("insert into practice_sessions (id, kind, episode_id) values ($1, 'story', 'dan-2')", [session])
  await turn()
  await assert.rejects(turn(), /duplicate key/)
  await assert.rejects(ana("insert into practice_sessions (kind, episode_id) values ('story', 'dan-2')"), /duplicate key/)
  await assert.rejects(ben("insert into practice_turns (session_id, turn, learner, client, labels) values ($1, 2, 'x', '[]', '{}')", [session]), /foreign key/)

  await ana("insert into practice_reports (message, labels, note) values ('hey', '{}', 'unfair')")
  await assert.rejects(ana("update practice_reports set verdict = 'unfair'"), /permission denied/)
})

test("nobody can flood the admin page with reports", async () => {
  const report = (labels: object = {}) => ben("insert into practice_reports (message, labels) values ('hey', $1)", [labels])

  await assert.rejects(report({ tone: "x".repeat(5000) }), /short_labels/)
  await assert.rejects(ben("insert into practice_reports (message, labels, client_line) values ('hey', '{}', repeat('a', 2001))"), /short_client_line/)
  for (let i = 0; i < 20; i++) await report()
  await assert.rejects(report(), /too_many_reports/)
  await ana("insert into practice_reports (message, labels) values ('hey', '{}')")
})

test("the numbers for the admin: different stories, everybody except admins, and only for the server", async () => {
  const boss = "33333333-3333-4333-8333-333333333333"
  await addAccount(boss, "Boss")
  await signInService(`update auth.users set raw_app_meta_data = '{"role": "admin"}' where id = $1`, [boss])
  const play = (user: string, episode: string, day: number, status = "done") =>
    server(
      `insert into practice_sessions (user_id, kind, episode_id, status, started_at, finished_at, local_day)
       select $1, 'story', $2, $4, at - interval '6 minutes', at, at::date from (select now() - make_interval(days => $3) as at) x`,
      [user, episode, day, status],
    )

  for (const day of [3, 2, 1]) await play(ANA, "dan-1", day)
  for (const [day, story] of ["josie-1", "dan-1", "josie-2"].entries()) await play(BEN, story, 30 - day)
  for (const story of ["josie-1", "dan-1", "josie-2"]) await play(boss, story, 1)
  // Turned around, but the second try is still open.
  await play(BEN, "dan-2", 0, "active")

  const [numbers] = await server("select * from admin_practice_numbers()")
  assert.deepEqual(
    [numbers.practised_this_week, numbers.opened_third_chat, numbers.still_there_in_week_5, Number(numbers.minutes_per_chat)],
    [2, 1, 1, 6],
  )
  await assert.rejects(ana("select * from admin_practice_numbers()"), /permission denied/)
})

test("the list for the admin page is for the server only", async () => {
  await assert.rejects(ana("select * from admin_list_users()"), /permission denied/)
  const found = await server("select email, role, ai_allowance_cents, total from admin_list_users('AN')")
  assert.deepEqual([...found], [{ email: "ana@example.com", role: "user", ai_allowance_cents: 200, total: 1 }])

  await ben("update profiles set display_name = 'ana@example.com'")
  const both = await server("select email from admin_list_users('Ana@example.com')")
  assert.deepEqual(both.map(({ email }) => email), ["ana@example.com", "ben@example.com"], "nobody gets ahead with someone else's address as a name")
})

test("deleting an account leaves nothing behind", async () => {
  const { rows } = await db.query<Row>(`
    with recursive emptied as (
      select 'auth.users'::regclass::oid as id
       union select conrelid from pg_constraint, emptied
              where confrelid = emptied.id and contype = 'f' and confdeltype = 'c'
    )
    select relname as name from pg_class
     where relnamespace = 'public'::regnamespace and relkind = 'r' and oid not in (select id from emptied)`)
  assert.deepEqual(rows, [], "rows in these tables would stay")

  await signInService("delete from auth.users where id = $1", [ANA])
  for (const table of ["agents", "messages", "practice_turns"]) {
    assert.equal((await db.query(`select 1 from ${table}`)).rows.length, 0)
  }
})

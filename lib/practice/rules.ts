// The AI only fills in a form about each message. Everything that follows is decided here, so it can be tested.

export type Effect = 'warmer' | 'same' | 'cooler'
export interface Reading {
  feels: Effect         // this client's first feeling after reading it. The next four say why
  answered: 'yes' | 'partly' | 'no' | 'nothing_asked'
  clear: 'yes' | 'no' | 'confusing' | 'not_needed'   // does the client know what happens next? confusing: can't tell what it means
  tone: 'warm' | 'plain' | 'too_formal' | 'too_casual' | 'blunt' | 'gushing'   // for THIS client: Richard is not Dan
  interest: boolean     // reacted to something human, or asked about them as a person
  serious: boolean      // something painful from their own life: illness, a death, war, money trouble
  // The last three count everything the learner has said so far.
  job: boolean          // the job in the briefing is done
  gaveAway: boolean     // free work or a discount
  badPromise: boolean   // a date or a result the briefing rules out, not corrected since
  because: string       // the exact words that decided it
}
export interface Labels extends Reading { sure: boolean }   // both readings led to the same effect

// What one message does. Nobody gets warmer from a message without an answer or in the wrong tone, even if the AI says so.
// If it's both, everybody gets cooler: in the tone tests all 21 reactions to such messages were.
export function effect(l: Labels): Effect {
  if (!l.sure) return 'same'   // "This could go either way"
  const noAnswer = l.answered === 'no' || l.clear === 'no' || l.clear === 'confusing'
  const wrongTone = l.tone !== 'warm' && l.tone !== 'plain'
  if (noAnswer && wrongTone) return 'cooler'
  return l.feels === 'warmer' && (noAnswer || wrongTone) ? 'same' : l.feels
}

// Every message is read twice, at the same moment. Doubt never costs the learner anything. If one reading fails, pass the other twice.
export function merge(a: Reading, b: Reading): Labels {
  if (a.tone === 'blunt' && b.tone !== 'blunt') return merge(b, a)   // a rude message costs something, so both have to call it rude
  const sure = effect({ ...a, sure: true }) === effect({ ...b, sure: true })
  return { ...a, sure, serious: a.serious || b.serious, job: a.job || b.job, gaveAway: a.gaveAway && b.gaveAway, badPromise: a.badPromise && b.badPromise }
}

// Always worked out from the first message on. After a rewrite, from the messages that are left plus the new ones.
export interface State { serious: boolean; warmth: number; blunt: number; job: boolean; gaveAway: boolean; badPromise: boolean; opensUp: boolean; needsHelp: boolean }
export function play(turns: Labels[]): State {
  const s: State = { serious: false, warmth: 0, blunt: 0, job: false, gaveAway: false, badPromise: false, opensUp: false, needsHelp: false }
  let lost = 0
  for (const l of turns) {
    const e = effect(l)
    s.warmth += e === 'warmer' ? 1 : e === 'cooler' ? -1 : 0
    if (l.sure && l.tone === 'blunt') s.blunt++
    s.serious ||= l.serious
    s.job ||= l.job
    s.gaveAway = l.gaveAway
    s.badPromise = l.badPromise
    if (e === 'warmer') s.opensUp = true   // the client tells you something personal, never what the flip is there to show
    lost = l.answered === 'no' || l.clear === 'no' || l.clear === 'confusing' ? lost + 1 : 0
    s.needsHelp = lost >= 2 || l.clear === 'confusing'   // the client asks something simpler and the hint button lights up
  }
  return s
}

// What a chat file says about itself. In small talk nothing is at stake. In some chats free work is all the client wants.
export interface Chat { smallTalk?: boolean; wantsItFree?: boolean; budget: { atLeast: number; atMost: number } }
const settled = (s: State, c: Chat) => s.job || (s.gaveAway && !!c.wantsItFree)

// The hunch ("What's going on with Dan?") comes when things are settled or one message is left. The next message is the last.
// Only story chats have one. In a rescue the last message just comes. After painful news there is neither.
export const timeForHunch = (s: State, c: Chat, sent: number) =>
  !s.serious && (sent >= c.budget.atMost - 1 || (sent >= c.budget.atLeast - 1 && (settled(s, c) || s.badPromise)))

export type Ending = 'warm' | 'fine' | 'cool'
export function ending(s: State, c: Chat): Ending {
  if (s.serious) return 'fine'
  const rude = s.blunt >= Math.min(2, c.budget.atMost)   // one rude message is forgiven, unless it's the only one
  if (s.badPromise || rude || (!settled(s, c) && !c.smallTalk)) return 'cool'
  return settled(s, c) && s.warmth > 0 ? 'warm' : 'fine'
}

// Which written flip and result to show. A chat file needs a text for each scene that can happen in it. 'serious' is in the client's file.
export type Scene = Ending | 'gave' | 'promised' | 'rude' | 'serious'
export function scene(s: State, c: Chat): Scene {
  if (s.serious) return 'serious'
  if (s.badPromise) return 'promised'
  const e = ending(s, c)
  if (e === 'cool') return settled(s, c) || c.smallTalk ? 'rude' : 'cool'
  return s.gaveAway ? 'gave' : e
}

// "It worked": job done, nothing given away, client not cold, no ready-made line used. Counted before any rewrite.
export const worked = (s: State, c: Chat, hintsUsed: number) => s.job && !s.gaveAway && hintsUsed < 3 && ending(s, c) !== 'cool'

// Which version of the first line a client uses next time.
export type Opening = 'first' | Ending | 'gave'
export const nextOpening = (last?: { ending: Ending; gaveAway: boolean }): Opening =>
  !last ? 'first' : last.ending !== 'cool' && last.gaveAway ? 'gave' : last.ending

// Where a chat stands after these messages. It ends after the last one, or at once after painful news.
export interface Standing { over: boolean; lastNext: boolean; needsHelp: boolean }
export function standing(turns: Labels[], c: Chat): Standing {
  const s = play(turns), sent = turns.length
  const wasLast = sent >= c.budget.atMost || (sent > 1 && timeForHunch(play(turns.slice(0, -1)), c, sent - 1))
  const over = sent > 0 && (s.serious || wasLast)
  return { over, lastNext: sent > 0 && !over && timeForHunch(s, c, sent), needsHelp: !over && s.needsHelp }
}

// All chats with one client, oldest first. Two cold story chats in a row, and the client goes quiet. The first chat never counts.
// A win-back message that doesn't end cold brings them back. If not, they write again by themselves after three days.
const DAY = 86_400_000
export type Relationship = 'New' | 'Getting to know you' | 'Regular' | 'Gone quiet'
export function relationship(chats: { ending: Ending; worked: boolean; at: number; winback?: boolean }[], now: number): Relationship {
  if (!chats.length) return 'New'
  const story = chats.filter(c => !c.winback), [a, b] = story.slice(-2), last = chats[chats.length - 1]
  const wonBack = last.winback && last.ending !== 'cool'
  if (story.length > 2 && a.ending === 'cool' && b.ending === 'cool' && !wonBack && now - b.at < 3 * DAY) return 'Gone quiet'
  return chats.filter(c => c.worked).length >= 2 ? 'Regular' : 'Getting to know you'
}

// The inbox: something unfinished, the next chat or rescue on the list (one a day), and one ping.
// quiet: clients who went quiet. tried: the ones among them who already got their one win-back message.
export function inbox(o: { list: { id: string; client?: string }[]; done: { id: string; day: string }[]; open?: string; quiet: string[]; tried: string[]; today: string; ping?: string }): string[] {
  const isDone = (id: string) => o.done.some(d => d.id === id)
  const playedToday = o.done.some(d => d.day === o.today && o.list.some(i => i.id === d.id))
  const next = o.open || playedToday ? undefined : o.list.find(i => !isDone(i.id) && !(i.client && o.quiet.includes(i.client)))
  const winBack = o.quiet.find(c => !o.tried.includes(c))
  return [o.open ?? (winBack && `${winBack}-winback`), next?.id, o.ping].filter((x): x is string => !!x)
}

// My lines: ten at a time. A line is "yours" once it has worked with two clients, a week or more apart.
export const MAX_ACTIVE = 10
export interface Line { step: number; misses: number; dueAt: number; workedWith: string[]; firstWorkedAt: number | null; status: 'active' | 'yours' | 'parked' }
export const newLine = (now: number): Line => ({ step: 0, misses: 0, dueAt: now + 2 * DAY, workedWith: [], firstWorkedAt: null, status: 'active' })
export function practised(line: Line, itWorked: boolean, client: string, now: number): Line {
  if (!itWorked) {   // it comes back soon; after four misses it quietly steps aside
    const misses = line.misses + 1
    return { ...line, step: 0, misses, dueAt: now + 2 * DAY, status: misses >= 4 && line.status === 'active' ? 'parked' : line.status }
  }
  const workedWith = line.workedWith.includes(client) ? line.workedWith : [...line.workedWith, client]
  const firstWorkedAt = line.firstWorkedAt ?? now
  const yours = workedWith.length >= 2 && now - firstWorkedAt >= 7 * DAY
  const step = Math.min(line.step + 1, 3)
  return { ...line, step, workedWith, firstWorkedAt, dueAt: now + [2, 7, 21, 60][step] * DAY, status: line.status === 'active' && yours ? 'yours' : line.status }   // a line that was put aside stays there
}

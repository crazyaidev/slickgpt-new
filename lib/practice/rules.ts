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
export function effect(l: Labels): Effect {
  if (!l.sure) return 'same'   // "This could go either way"
  const off = l.answered === 'no' || l.clear === 'no' || l.clear === 'confusing' || (l.tone !== 'warm' && l.tone !== 'plain')
  return l.feels === 'warmer' && off ? 'same' : l.feels
}

// Every message is read twice, at the same moment. Doubt never costs the learner anything. If one reading fails, pass the other twice.
export function merge(a: Reading, b: Reading): Labels {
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
// Only story chats have one. After painful news there is none: the client says something kind, and the chat ends there.
export const timeForHunch = (s: State, c: Chat, sent: number) =>
  !s.serious && (sent >= c.budget.atMost - 1 || (sent >= c.budget.atLeast - 1 && (settled(s, c) || s.badPromise)))

export type Ending = 'warm' | 'fine' | 'cool'
export function ending(s: State, c: Chat): Ending {
  if (s.serious) return 'fine'
  if (s.badPromise || s.blunt >= 2 || (!settled(s, c) && !c.smallTalk)) return 'cool'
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

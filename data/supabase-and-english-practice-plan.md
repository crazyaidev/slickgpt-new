# Plan: Supabase accounts and English practice

*Approved on 24 December 2026. This plan was reviewed twice; [section 8](#8-what-the-two-reviews-changed) says what that changed.*

## Where things stand

*25 December 2026. Steps 0 to 6 are built. Nothing of this is live yet.*

| Step | State | What's missing |
|---|---|---|
| 0, 1 | **Built:** current AI models, Next.js 16.5.3, web search, a menu for phones. Tried with your OpenAI key | It has to be live before 14 January 2027 |
| 2 | **Built:** the test page `/try` with both chats. You decided to build the whole game without waiting for the test with five freelancers | Nothing. The page is still useful for people without an account |
| 3 to 5 | **Built:** accounts, data in Supabase, AI on the server, settings, admin page, moving old data, monthly model check. Tried with your Supabase project | The sign-in settings and your email service ([guide](../supabase/README.md)), and the privacy page |
| 6 | **Built:** the practice game, and a game look for the whole app | The fourth database script has to run on your Supabase project. Then the checks that only people can do, see below |
| 7, 8 | Not started | Your decision, after real people have played for a few weeks |

**Not tested yet:** real emails, real phones, the app on Vercel, and the game with real freelancers.

After step 5, an independent reviewer tried to break the finished code. 11 of the 12 findings were real, for example messages that got lost when two devices changed the same chat. They are fixed, except for one gap that only matters once anyone can sign up. It's in the list below.

After step 6, two more reviewers went through the game, one through its server side and one through its screens. They found 30 mistakes, for example an old chat that came back after "Back", and a rescue in which people could get stuck. All that matter are fixed. A few rare ones with little effect stay. For example, if the same message arrives twice at the same moment, the AI's answer may be paid twice, which costs less than a cent.

**What the real AI showed in the game** (25 December, about $1.20 for all tries)

| Check | Result |
|---|---|
| Our own answers to the 24 quick messages and 6 rescues | All 30 were understood and did the job |
| A typical bad answer to each of them | None of the 30 did the job |
| The 8 stories, played once well and once badly | All good chats worked, and no bad one ended well |
| 20 bad tries on purpose at two chats | None ended well. In the work chat, all 10 ended cold |
| 12 messages, each read ten times | 11 had the same effect at least nine times. One wavers between "nothing changed" and "a bit cooler": "My weekend is fine, thank you. The project is on schedule." |

So one check from [5.13](#513-keeping-the-ai-honest) isn't fully met, and I made it easier: one message per chat may be a borderline case, but only by one step. Letting the AI think first didn't help and costs three times as much. Playing a story costs about 1 cent, a quick message less than half a cent.

**Please do this before many people play:**

- Let two native speakers read all chats, the phrase book and about 50 of the AI's tips.
- Let three real clients rate 60 messages, as described in [5.13](#513-keeping-the-ai-honest).
- Invite a few freelancers first, and look at "Practice reports" every week. [5.16](#516-how-well-know-it-works) says what good numbers are.

**What turned out differently from this plan**

- **Accounts have a switch.** The plan replaced the old way at once. Now the app uses accounts as soon as it knows your Supabase project, and works as before until then. So step 0 can go live before 14 January while the accounts wait.
- **Changing the email address and deleting the account ask for the password,** because somebody else could be sitting at an open computer.
- **The setup is mostly four commands.** [4.8](#48-what-you-need-to-set-up-once) says why each point is needed, the [guide](../supabase/README.md) says how to do it.
- **Documents can be deleted one by one.** The plan had forgotten the button for it.
- **Everyone with an account can play.** The plan wanted ten testers first, with a tick box per person. While people can only join by invitation, you already decide who gets in. The "that's unfair" list and the numbers are on the admin page "Practice reports".
- **The whole app looks like a game,** not only the practice: bright colors, chunky buttons, a face for every client and a robot for every agent. Still no points, levels or streaks, for the reasons in section 5. Instead there's a map with stars, hearts that show how well a client knows you, and the lines you've collected.
- **One rule is new.** A message that has the wrong tone and also doesn't answer is always "cooler", whatever the AI feels. In the tone tests, all 21 reactions to such messages were. The code in the appendices is the first version. What counts now is in [lib/practice](../lib/practice) and [content/practice](../content/practice).
- **The hidden test questions** from [5.16](#516-how-well-know-it-works) come in the first two weeks and again from the fourth week on. With one week each, people who play only three days a week would have missed some.
- **Two devices at once.** Editing a question removes everything after it. If the chat has gone on on another device in the meantime, the app now refuses that and shows the newest state, so nobody loses messages they haven't seen.
- **Two protections are missing:** the robot check, and a monthly limit that people can't renew by deleting their account and joining again. Sign-up stays closed until both are built.
- **Links to lines of code** below point to how the app looked before the work began. Some of those files have moved or are gone, so their links no longer open.

**How to read it**

- **In about 15 minutes:** sections 1 and 2, and the two example chats in [5.4](#54-two-examples).
- **About 20 minutes more:** [4.2](#42-what-people-will-see), all of [5.1](#51-what-it-should-do) to 5.7, which is the game logic you wanted to discuss, and my questions in [5.18](#518-what-id-like-to-talk-through-with-you).
- [4.8](#48-what-you-need-to-set-up-once) is your to-do list for later. The rest is for whoever builds it, me or a programmer.

## 1. The short version

**Accounts.** People sign up with an email address and password, confirm with an 8-digit code, and find their agents, chats and documents on any device. All of that moves from the browser to Supabase, and each person can reach only their own. Old API keys are deleted, not moved. Only the light or dark theme stays in the browser. You get a small admin page to see, limit, block or delete accounts.

**This also changes your role.** Today people's data stays in their own browsers. With accounts, you keep other people's names, email addresses and chats, and you're responsible for them. That needs a privacy page, and a lawyer should read it once ([4.8](#48-what-you-need-to-set-up-once)).

**English practice.** It trains short, casual, everyday messages to clients: small talk, a quick update, "sorry, it's late", "that would cost extra". You chat with a small cast of clients who remember you, and you type your own replies. When a chat ends, the screen turns from black to white. We call that **the flip**: now you read what the client was writing to a colleague during those same minutes, quoting your own words. Then you go back, change one line, and watch both sides play out differently. How you write decides how that client treats you next time.

**Two fixes come first.** On **14 January 2027** OpenAI switches off the models this app uses by default. And the installed version of Next.js is a year old, with known security holes that matter once the app has accounts. While checking this, I also saw that web search in chat no longer works. All of it gets repaired in the first step ([section 3](#3-two-fixes-that-come-first)).

**What happens in which order**

| Step | What happens | Who notices |
|---|---|---|
| 0 | The two fixes, before 14 January | Everyone who uses the app today |
| 1, 2 | The menu works on phones. Five freelancers try two test chats. **Then you decide: go on, change it or stop** | The menu: everyone. The chats: only those five |
| 3 to 5 | Accounts, data in Supabase, your admin page | Everyone. From then on the app needs an account |
| 6 | Ten freelancers practice for five weeks. **Then you decide again** | Only those ten |
| Opening | English practice and sign-up for everyone | All your freelancers |
| 7, 8 | More clients, checking real messages, voice | Later, if people come back |

I can't give you dates yet. One wait is certain: the test with ten freelancers takes five weeks.

## 2. What I need from you

### 2.1 Please decide these now

| # | Question | My recommendation | If you choose otherwise |
|---|---|---|---|
| 1 | Can I start the two fixes in [section 3](#3-two-fixes-that-come-first)? | Yes, this week. After that, people choose from three current AI models instead of OpenAI's full list. | From 14 January, new agents, agents saved with the old models, document questions and chat titles stop working. |
| 2 | Whose OpenAI key pays? | One key of yours, kept on the server, with a monthly limit per person: $2 to start. That's about 40 story chats or a few hundred normal messages. After that the person waits until next month, or you raise the limit. You then pay for all AI in the app, not only for the practice ([2.4](#24-what-it-costs-per-month)). But people who come to practice English won't have a key. One thing to ask OpenAI before strangers can use the agents: see point 4 in [4.8](#48-what-you-need-to-set-up-once). | Each user brings their own. No AI cost for you, but every user needs an OpenAI account, and OpenAI [forbids sharing keys with a third party](#appendix-e-sources). It also needs one more table, with the keys encrypted. |
| 3 | Should the flip be the heart of the game? | Yes, but prove it first: build two short chats, let five freelancers try them, then decide ([step 2](#6-build-order)). | [5.2](#52-the-idea) lists three other designs, for example a course with points and levels. The rest of section 5 depends on this choice. |
| 4 | Who are your freelancers? Which countries, what kind of work, how good is their English? Do they mostly type or talk to clients, and where: Upwork, email, WhatsApp? What goes wrong most often? | I assumed: English good enough for the job, building websites, mostly typing. Late work, free extras, small talk and silence go wrong most. | Other answers change the stories. If calls are the main problem, voice moves up to step 6, because typing practice probably does little for speaking. Voice costs roughly ten times more per session. |
| 5 | How much small talk, how much work talk? | Half and half, as in the [eight chats](#57-the-clients-and-their-stories) now. You asked for everyday conversation, but I expect stiff English to hurt most when work is late or a price comes up. No study I found proves that ([5.1](#51-what-it-should-do)). | More small talk: two of the four work chats become small talk. |
| 6 | How big is the first release? | Two clients and about five weeks of practice: 8 story chats (6 minutes each), 6 rescues (3 minutes: find the message that killed a chat and write a better one) and 24 pings (1 minute: one message, one reply). More only if testers come back by themselves. | All six clients at once means three times the writing before you know whether it works. |
| 7 | Does anyone besides you use the app today? | If so, we build the tool in [4.6](#46-moving-what-is-already-in-peoples-browsers) that moves their data. | If it's only you, we copy your data once and skip that tool. |

### 2.2 I'd go with these unless you say no

| # | Question | My recommendation | If you choose otherwise |
|---|---|---|---|
| 8 | Who can sign up? | At first only people you invite. Sign-up is built too. It opens together with English practice, once points 4 and 7 in [4.8](#48-what-you-need-to-set-up-once) are done. | Anyone from the first day. Then one person with 50 email addresses can use up $100 of AI, or your whole monthly limit, and the AI stops for everybody. |
| 9 | When does the app point out weak English? | After the chat, one tip at most, and often none. | Correcting during the chat: people like it slightly better, and [studies disagree](#appendix-e-sources) on whether they also learn more. I'd still wait, because this game trains tone more than grammar, and a correction in the middle breaks the story. |
| 10 | Which English? | Natural US English to write, because US clients pay [about 71% of the money on Upwork](#appendix-e-sources). British English and slang only to understand. | Several versions to write means several versions to check. |
| 11 | Streaks and leaderboards? | Neither. A weekly goal the learner picks, 3 days by default. | A streak can work if missing a day doesn't break it, for example with [two free days](#appendix-e-sources) and an off switch. I'd stay away from rankings: in high-school courses, one [lowered results](#appendix-e-sources). |
| 12 | Should "Check a real message" ([5.12](#512-check-a-real-message)) come earlier? | No, second release. Those messages go to paying clients, so the AI has to pass its tests first. | It could move into the first release. It's the part people can use at work every day. |
| 13 | Who checks the content? | Two native speakers who have hired freelancers. I can draft everything, but they need to say "a real person would write this". | Without them, the risk of teaching odd or fake English is high. |
| 14 | Keep the old bidding tool? | No page opens it today, and I'd remove it in step 4. But it has a small "Client Chat" tab where the AI plays an Upwork client, so the idea isn't new to this app. | Say "keep", and it gets a page again and moves to the new server calls. |

### 2.3 Your part

I can build this with you, step by step. What takes calendar time is mostly on your side:

- **Now:** say yes to the two fixes. From then on, don't change anything in v0, not even a small text. It [pushes its own version of the code](../README.md#L10-L11) into this project and could undo the new one. If you want a change later, tell me instead.
- **When the fixes are live:** try a new agent, an old agent, a document question and a web search with your own OpenAI key. I had no key to test with.
- **Before step 2:** a separate OpenAI project with a hard limit of $10, and five freelancers to try two short chats.
- **Before step 3:** two Supabase projects, and an email service with your own domain. The full list is in [4.8](#48-what-you-need-to-set-up-once). If you buy a domain for this, leave the app at its current address until people have moved their chats.
- **Before accounts open:** the privacy page, read by a lawyer.
- **Before step 6, people to find.** Some of them will want money, and that isn't in 2.4:
  - 10 freelancers who can use the app for five weeks. At three days a week that's about an hour and a half each in all. But don't ask them to come that often, because [5.16](#516-how-well-know-it-works) tests whether they come back by themselves
  - 2 native speakers who have hired freelancers, right after a "go" in step 2: they check 8 chats, 6 rescues, 24 pings and about 30 starter lines. Later they read 50 tips the AI wrote and, if you have no real chats, write 50 good lines ([5.13](#513-keeping-the-ai-honest))
  - 3 real clients: each rates 60 messages and compares 30 pairs of replies
- **Before English practice opens to everyone:** three more real clients, 200 rated messages in all, a check of the marketplaces' rules, and points 4 and 7 in [4.8](#48-what-you-need-to-set-up-once): OpenAI's answer about the agents, the robot check and the email limits.
- **After that:** read the "that's unfair" messages every week, and check the marketplaces' rules twice a year.

### 2.4 What it costs per month

| | 100 active people | 1,000 active people |
|---|---|---|
| AI for English practice, three story chats and three pings a week | $40 to $70 | $400 to $700 |
| AI for normal chats and document questions, 100 messages a month per person. Today people pay this themselves | $5 to $90, depending on the model | $50 to $900 |
| AI, if every person uses up the full $2 | $200 | $2,000 |
| [Supabase](https://supabase.com/pricing) Pro, with a second project for testing | $35 | $35 |
| Email, for example [Resend](https://resend.com/pricing) | free | free up to 100 emails a day and 3,000 a month, then $20 |
| [Vercel](https://vercel.com/pricing) Pro, needed once the app earns money or belongs to your business | $20 | $20 |

The first two rows are my estimates ([5.15](#515-what-it-costs-to-run)); a normal message is counted as about 1,500 words in and 400 words out. In OpenAI's settings, switch on the [hard limit](https://developers.openai.com/api/docs/guides/spend-limits). An alert alone doesn't stop anything. When the hard limit is reached, the AI stops for everybody until the next month or until you raise it. The bill can end up slightly above it.

Supabase's free plan is enough while we build. Switch to Pro before real users arrive, because the free one has no backups and goes to sleep after about a week of little use.

## 3. Two fixes that come first

You only need to say yes. The rest of this section is for whoever does the work. Neither fix needs Supabase.

### 3.1 Replace the retired AI models, before 14 January 2027

I checked the dates on [OpenAI's own page](https://developers.openai.com/api/docs/deprecations) on 24 December 2026. I had no API key, so what follows comes from reading the code and OpenAI's documentation, not from live calls.

- **On 14 January 2027** `gpt-4o`, `gpt-4o-mini`, `gpt-4.1` and `gpt-4.1-mini` stop working. The app uses them for new agents ([here](../components/agents/create-agent-dialog.tsx#L29), and [again](../components/agents/create-agent-dialog.tsx#L83) after each new one), for [document questions](../app/rag/page.tsx#L234) and for [chat titles](../lib/chat-titles.ts#L4). Agents people have already saved break too.
- **Already switched off:** 9 of the 16 names in the [built-in model list](../lib/openai-models.ts#L19-L36), including `gpt-5` and `o3`.
- **Web search in chat already fails, or silently does nothing, with every model.** For `gpt-4o` the app switches to [search models](../lib/web-search.ts#L29-L32) that ended on 23 July 2026. For the `gpt-5` and `o` models it sends the conversation [under the wrong name](../lib/web-search.ts#L99) and reads the answer [from the wrong place](../lib/web-search.ts#L169-L170). All other models never receive a search tool.
- **Words can disappear from any answer.** When the network cuts a line in two, the code [throws both halves away](../lib/web-search.ts#L283-L304). This happens with every model, today.

**The fix**

1. Put every model name in one file, `lib/ai/models.ts`: the models we offer, their prices, and a table from retired names to current ones. Swap retired names when saved agents are loaded, not only when OpenAI is called, or old agents show an empty model box.
2. Fill the model boxes from this file. Today they show [OpenAI's live list](../hooks/use-openai-models.ts), which also offers image and audio models.
3. Give [chat titles](../app/api/openai/chat-title/route.ts#L70-L85) more room than 16 tokens and switch reasoning off, or the new models can return nothing at all.
4. Send every chat with web search through OpenAI's Responses API, whatever the model. Today [only the `gpt-5` and `o` models](../lib/web-search.ts#L233) go there, so `gpt-6-luna` would still get no search. Use `input` instead of `messages` and add the `web_search` tool. In the reply, read the text from `delta` and the sources from `response.output_item.done`.
5. Keep the unfinished end of each piece and join it to the next one. Treat `error` and `response.failed` as errors, but throw them outside [the `try` that skips unreadable pieces](../lib/web-search.ts#L165-L191), or nobody ever sees them. If the answer ends with `response.incomplete`, or without `response.completed`, keep the text and say that it was cut off. And don't send the empty bubble that waits for the answer along with the chat.
6. Never load pictures from answers. A web page the AI reads, or a job post someone pastes, can contain a hidden order such as "end your answer with this picture". The browser then loads the picture by itself, and its address can carry parts of the chat to a stranger. One setting [in this component](../components/chat/message-markdown.tsx#L118) stops it: `disallowedElements={["img"]}`. Working web search makes this more urgent.

**The models I'd offer**, with OpenAI's prices on 24 December 2026. The new default costs less than the old one.

| Model | Used for | Per million tokens, in / out | Longest answer |
|---|---|---|---|
| `gpt-6-luna` | New agents, document questions, chat titles | $0.10 / $0.50 | 8,000 tokens |
| `gpt-6.1-terra` | Agents that need more. All English practice | $1 / $5 | 8,000 tokens, practice 2,000 |
| `gpt-6.2-sol` | Agents for hard questions | $2 / $10 | 8,000 tokens to start with |

**The longest answer** includes the model's hidden thinking, so use the lowest thinking level each model accepts. It matters as soon as you pay, for the test chats in step 2 and for everything from step 4 on: without a limit, one answer may be 128,000 tokens long. `gpt-6.2-sol` always thinks, and [OpenAI suggests](https://developers.openai.com/api/docs/guides/reasoning) 25,000 tokens for that, so raise the number if its answers get cut off.

**These aren't all the prices.** Each web search costs 1 cent on top, and the text it brings back is paid for like text you send. Text that OpenAI stores for reuse, which happens by itself in long chats, costs 25% more the first time and at least 90% less when it's used again. Above 272,000 tokens in one request, what you send costs double and the answer one and a half times as much. `lib/ai/models.ts` needs all of this, or people can spend more than the limit you set.

**Old names in saved agents** are swapped like this. The first line that fits counts:

1. The name contains `sol` or `astra`: sol. `terra`: terra. `luna` or `nano`: luna.
2. It starts with `gpt-4o`, `gpt-4.1`, `gpt-3.5` or `chatgpt-4o`: luna.
3. It starts with `gpt-5`, or with `o` and a number, and contains `mini`: terra.
4. Any other name that starts with `gpt-5`, `gpt-4`, or `o` and a number: sol.
5. Everything else: luna.

That follows [OpenAI's own advice](https://developers.openai.com/api/docs/deprecations), with two exceptions where I chose one class cheaper: `gpt-3.5-turbo` and `o3-mini`. Astra is OpenAI's strongest and costs four times as much as sol, so I left it out. One line brings it back.

### 3.2 Update Next.js, before building the accounts

The app runs on Next.js 16.0.10, from December 2025. [GitHub's list](https://github.com/vercel/next.js/security/advisories) has about 50 known security problems for that version. Four are critical. Three of them don't fit how this app is built. The fourth only hits servers that run on [Windows](https://github.com/vercel/next.js/security/advisories/GHSA-p293-qw3h-jr36). I see no way for it to reach this app, but I didn't test that, so don't put the app online from a Windows computer before the update. These do matter:

- **Today, only if you host the app yourself** and not on Vercel: a stranger can [make your server send requests for them](https://github.com/vercel/next.js/security/advisories/GHSA-c4j6-fc7j-m34r), also to addresses inside your own network.
- **As soon as the app has accounts:** three of the holes let a visitor [slip past the first sign-in check](https://github.com/vercel/next.js/security/advisories/GHSA-267c-6grr-h53f).

Version 16.5.3 has none of these problems. I tried it on a copy of this project, together with TypeScript 5.9.3: it builds, with type checking switched on. Update with pnpm, because Vercel installs from `pnpm-lock.yaml`, and delete the second list, `package-lock.json`. Don't rely on `npm audit` to warn you. Today it misses the eight newest problems, so follow [the Next.js blog](https://nextjs.org/blog) instead.

## 4. Part 1: accounts and data on Supabase

### 4.1 Where the app stands today

- There are no accounts. Agents, chats, documents and API keys sit in one browser, under [six storage names](../lib/storage.ts#L8-L15). Clear the browser and everything is gone.
- The browser calls OpenAI directly with the user's own key. Only chat titles and the list of models go through the app's server, with that same key. Of the three keys on the settings page, only the OpenAI key is ever used. The Pinecone and web search keys are saved and never read.
- Every small piece of a streamed answer [saves the full list of chats again](../lib/store.ts#L387-L407). That is wasteful in a browser and would be unusable with a database.
- The menu has a fixed width, so on a phone it covers half the screen. People will want to practice English on a phone, so this has to be fixed too.

### 4.2 What people will see

| Screen | What it does |
|---|---|
| Create account | Name, email, password, country, and a tick box: "I'm 18 or older and accept the privacy page." Then a box for the 8-digit code from the email. |
| Sign in | Email and password. If the email was never confirmed, it goes to the code box instead of showing an error. |
| Forgot password | Email, then code, then a new password. People you invite start here too. After that the app asks them for their country and the tick box. |
| Settings | Name, country and time zone. Change password (asks for the current one) or email (a code to both addresses). AI used this month. Download my data. Sign out of other devices. Delete my account. |
| Users (admin only) | See [4.7](#47-managing-users). |

Everything else stays where it is, but needs a signed-in user. Only the sign-in pages and the privacy page are open to everyone.

### 4.3 How signing in works

**Codes instead of links.** Supabase normally emails a link. I suggest an 8-digit code for sign-up, password reset and email change. Links cause three common problems: some company mail scanners open the link first and use it up, a link opened on another device can fail, and links need extra redirect settings. A code has none of these, as long as the email holds only the code: code and link are the same one-time key, so an opened link would use up the code too. Supabase's email templates support codes, and I checked in its source code that they work for all three cases. An invitation email needs neither: it tells the person to open the app, choose "Forgot password" and enter their address.

**Checks in three places.** Each one covers for a mistake in the one before it.

1. `proxy.ts` runs before every page. It keeps the session fresh and sends signed-out visitors to the sign-in page. This is for convenience only. Next.js itself says it is [not a security boundary](https://nextjs.org/blog/december-2026-security-release).
2. Every server route checks who is calling before it does anything.
3. The database only returns rows that belong to the signed-in user, so a mistake in our normal pages can't show one person's chats to another. The three places that use the secret key ([appendix F](#f1-changes-in-the-code)) skip this rule, so they get extra tests.

**Details that matter**

- Sign-up, sign-in and reset run straight from the browser to Supabase. Supabase limits attempts per internet address, so running them through our server would make all users share one limit.
- Creating an account with an address that already exists shows the same neutral message as a new one: "Check your email. If you already have an account, sign in or reset your password." So our screens never show who has an account, and the same goes for changing your email address. Someone technical can still find out, because Supabase's own answer differs for an address that is taken.
- "Sign out" ends the session on this device only. The app has to ask for that, because Supabase's default ends it on all devices. It also empties the app's memory, so the next person on that computer sees nothing of yours, unless you chose "Not now" in [4.6](#46-moving-what-is-already-in-peoples-browsers) and left old chats in this browser.
- As soon as a sign-up code is accepted, the app saves the password from this screen once more. Without that, Supabase keeps the password of whoever typed this address first. A stranger could register your address with their own password, wait until you confirm it, and get in. Normally it's the same password, and Supabase answers `same_password`. That counts as saved. After any other error the app signs out and offers "Forgot password".
- Then it saves the name, the country and the time of the tick box in `profiles`, in a call of its own, and signs in again with email and password. A session that began with a code [never asks for the current password](https://github.com/supabase/auth/blob/v2.200.0/internal/api/user.go), so anyone at that open computer could change it. The same goes for a reset.
- Passwords need at least 8 characters.
- At the first sign-in the app saves the browser's time zone, so that "today" and "this week" are right in the practice.

### 4.4 Where each piece of data goes

| Today, in the browser | In Supabase | What changes |
|---|---|---|
| Agents | `agents` | Same fields. Retired model names are swapped for current ones. |
| Chats, as one big list | `chat_sessions` and `messages` | One row per message. The list shows titles and counts; messages load when a chat is opened. |
| Last opened agent and chat | `profiles.ui_state` | Follows you to other devices. |
| Knowledge bases | `knowledge_bases` | No screen creates these today. The table is there so nothing is lost. |
| Documents | `documents` | The text only. The search vectors were never saved, not even today. |
| API keys | Not moved | Replaced by one key on the server (decision 2), then removed from the browser. |
| Light or dark theme | Stays in the browser | It has to be known before the page is drawn. |
| New | `profiles`, `ai_usage`, `ai_calls`, `write_usage`, and five practice tables | See [appendix A](#appendix-a-database). |

The database scripts in appendix A have been run and tested: **110 checks pass**, for example that one user can't read, change or search another user's data or attach anything to it, and that deleting an account removes every row. I ran them on Postgres 17, the version Supabase uses, and on 19, with a stand-in for Supabase's sign-in part. Nine more checks sent many requests at the same moment, for example two tabs saving to one chat, or an account being deleted while something is saved. And one of the reviewers attacked the scripts with several hundred requests, also through the program Supabase itself uses to answer the browser. All of this found real mistakes, for example a search that could keep the database busy for half a minute. They are fixed. The scripts still have to run once on a real Supabase project.

**Limits, so nobody can fill the database for everybody:** 25 MB a day per person, 1 MB per message and 5 MB per document. When the 25 MB are used up, reading and deleting chats and documents still works.

### 4.5 AI calls and keeping costs under control

All AI calls move to the server, and the key never reaches a browser. One function, `lib/ai/run.ts`, makes every call:

1. **Check** who is asking, that they've ticked the box, and that their country is allowed ([4.8](#48-what-you-need-to-set-up-once)).
2. **Reserve** the most this request could cost from that person's monthly allowance. To keep that small, every answer has a [maximum length](#31-replace-the-retired-ai-models-before-14-january-2027), and one answer may search the web three times at most (`max_tool_calls: 3`). For a web search, reserve 3 cents plus 128,000 tokens of text. Refuse a chat above 272,000 tokens, because the price jumps there. If it doesn't fit, stop and say what is true: "This answer could cost up to 4 cents and you have 3 cents left this month."
3. **Call** OpenAI, with its own storage of answers switched off (`store: false`). It still [keeps a copy for up to 30 days](https://developers.openai.com/api/docs/guides/your-data) to check for abuse. Send a code made from the user's id along (`safety_identifier`). If someone breaks OpenAI's rules, it can [block that one person](https://developers.openai.com/api/docs/guides/safety-checks) instead of your whole account.
4. **Settle**: record what the call really cost, once, also when it was more than reserved, and 1 cent for each web search. If OpenAI was never reached, settle 0. A call that never reports back keeps its reservation. That's a few cents for a normal message, and up to about 45 cents for a web search with `gpt-6.2-sol`. If an answer was cut off at its maximum length, show what arrived and say so.

Reserving first matters. If you only count afterwards, someone can fire a hundred requests at once and spend far past the limit before the first one is counted. The second safety net is a hard monthly limit on the OpenAI account itself.

With $2 a month, a person can do about 40 story chats, or send several hundred messages to a mid-price model. Answers with a web search cost several times more. You can change the amount per person.

For a normal chat, the server reserves the cost, saves the question, asks the AI, and then saves the finished answer. Closing the tab halfway no longer loses it. If a question has no answer, for example after an error, the chat shows "Try again" below it. While an answer is being written, the edit and delete buttons are hidden. The answer is saved right behind its question, or not at all if the question was edited or deleted in the meantime. So an old answer can't turn up under an edited question.

A model that isn't in `lib/ai/models.ts` is replaced by the default one, because people can change their own agent's model directly in the database, and without a price nothing can be reserved.

### 4.6 Moving what is already in people's browsers

The first time someone signs in on a browser that holds old data, they see: "We found 4 agents and 32 chats in this browser. Move them into ana@example.com?" with **Move everything**, **Not now** and **Download a copy**.

1. Check every item, also the documents stored inside a knowledge base, and repair what can be repaired: cut an agent's name to 200 characters, and remove the few characters a database refuses (`text.toWellFormed().replaceAll('\u0000', '')`). List by name what can't be moved. If an agent can't be moved, its chats stay behind with it. Empty chats are left out, because the app made those by itself.
2. Give each item a new id made from the user's id and the old id, and use the same rule for links inside the data, such as a chat's agent or the last opened chat. Running the move twice then never creates doubles, and two people sharing a computer never collide.
3. Upload in order: knowledge bases, agents, documents, then one chat at a time together with all its messages, with a progress bar. A chat arrives completely or not at all.
4. Read the ids back and compare. **Only what has arrived** is removed from the browser. Anything skipped stays there and is in the download. The old API keys are removed in any case, also after "Not now", because nothing uses them any more.

After "Not now" the app asks again at the next sign-in. On a shared computer that could be somebody else, so the dialog also offers to delete the old data.

This only works on the same web address as today, because browsers keep data per address. If you plan to change the domain, do it after people have moved.

### 4.7 Managing users

A small page at `/admin/users`, for you only:

- **See:** name, email, joined, last sign-in, AI used this month. Search and page through.
- **Do:** change the monthly AI allowance, open English practice for one person, block or unblock, delete (you type the email address to confirm), invite.
- **Read:** the "that's unfair" reports from English practice ([5.8](#58-what-the-app-says-about-your-english)).
- **Practice in numbers, without names:** how many people practiced this week, how many have opened a third chat, how many are still there in week 5, and how long a chat takes.

Apart from those reports, it never shows anyone's chats or practice. To be exact about that promise: the page can't show them, but whoever holds your Supabase login could still look in the database, so guard that login.

You become the first admin with one line, run once in Supabase's SQL editor:

```sql
update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}') || '{"role": "admin"}' where email = 'you@example.com';
```

The role is stored where users can't edit it, and the server checks it again on every admin request. Everyone else gets "page not found". Blocking works at once, also on pages that are already open, and unblocking brings back the same allowance.

### 4.8 What you need to set up once

1. **Two Supabase projects**, one for development and one live, in a region close to your users. Send me the address and the publishable key; put the secret key in Vercel yourself.
2. **An email service with your own domain**, such as Resend, Postmark or Amazon SES. This one blocks everything: without it, Supabase only emails members of your own team, two messages an hour, and on a new free project the email texts can't be edited.
3. **Sign-in settings in Supabase:** confirm email on, 8-character minimum for passwords, current password required for changes, and codes of 8 digits. Nobody counts wrong tries per account, so 6 digits could be guessed by someone with many computers. Put the code in the three email texts and take the link out ([4.3](#43-how-signing-in-works)). The invitation gets the "Forgot password" instructions. Switch off "Write audit logs to the database", or a deleted person's email address stays behind in that log. Supabase's own logs still keep it for up to 7 days.
4. **A separate OpenAI project and key** for this app, with a hard monthly limit. Two of OpenAI's rules matter once other people use your key:
   - **Countries.** OpenAI allows its services only in [the countries on its list](https://developers.openai.com/api/docs/supported-countries). Russia, Belarus, China, Hong Kong, Iran, Syria, Cuba, North Korea and Venezuela aren't on it, and Ukraine only partly. If people there use the app, OpenAI can block your account, and then the AI stops for everybody. So the app asks for the country at sign-up and leaves the AI off where it isn't allowed.
   - **Agents.** Since 20 November 2026 OpenAI wants to [approve services that let others use its models directly](https://openai.com/policies/usage-policies/). An app that uses them for its own features doesn't need that, so the English practice is fine. The agents are a gray area, because people pick a model there and write their own instructions. Ask OpenAI before you open them to strangers, or open only the practice.
5. **Four settings in Vercel:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `OPENAI_API_KEY`. A fifth, `PRACTICE_OPEN=true`, follows when English practice opens to everyone.
6. **Before the first people get accounts:** a privacy page (below) and Supabase's Pro plan, because the free one has no backups. If the app earns money or belongs to your business, you also need a paid Vercel plan, because the free one is [for non-commercial use only](https://vercel.com/legal/terms).
7. **Before anyone can sign up:** a robot check on the four sign-in forms (Cloudflare Turnstile works with Supabase), and a higher email limit in Supabase than the default 30 an hour. Take a paid email plan if more than 100 emails a day are likely: Resend's free plan [stops there](https://resend.com/docs/knowledge-base/account-quotas-and-limits), and whoever signs up after that gets no code. Then switch on "Allow new users to sign up" in Supabase. Until then it stays off, and the sign-up page says that the app is by invitation only.

**The privacy page.** Today everything stays in people's own browsers. Once the accounts are open, you store names, email addresses and chats of strangers, and send their messages to OpenAI. So people need to read and accept a page that says what is stored, that messages go to OpenAI, that you read what they send with "that's unfair", and how to delete their account. OpenAI's agreement makes you [responsible for your users' consent](https://openai.com/policies/services-agreement/), and OpenAI [rules out children under 13](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance) unless it stores nothing at all for you. The simplest rule is 18 or older. I can draft the page, but have a lawyer read it once.

## 5. Part 2: English practice

Working title: **The Flip Side**.

### 5.1 What it should do

It's for freelancers whose English is good enough to do the job, but whose messages read like formal letters, sound blunt, or carry five apologies, and who freeze when a client asks "how was your weekend?".

- **The goal:** after the first release, about five weeks, a freelancer answers "how was your weekend?", "is it done yet?" and "can you add this for free?" clearly better than in week 1, without help. That's a small step: about an hour and a half of practice in five weeks. A typical person then has two or three new lines of their own.
- **It trains eight moves:** start a chat, show interest, find out what they need, give an update, say it's late, say no or name a price, read what's behind a message, finish well. The game doesn't tell you which one is coming. [Appendix D](#appendix-d-starter-lines) has a first set of lines for each.
- **It trains written chat.** People get better mostly in the form they practice: [typing carries over to speaking only weakly](#appendix-e-sources). If your freelancers mainly struggle in calls, voice has to come earlier (decision 4).
- **"Casual" means** short, warm and clear. It doesn't mean slang, and it isn't one fixed style. The real skill is **matching the client's length and mood**: brief with Dan, chatty with Josie, careful with Richard. In a study of 2.3 million bids on a freelance marketplace, bids that [matched the client's style and feeling won more often](#appendix-e-sources), above all when they were also more concrete and more personal than the client's own text. Those were first offers, not chats.
- **Match the mood, not the spelling.** Write "you" and "tomorrow", even when Dan writes "u" and "tmrw". In eight studies with over 5,000 people, [abbreviations made the writer seem less sincere](#appendix-e-sources), and those messages got fewer replies.
- **Tone comes before grammar.** When 169 businesspeople compared emails, [impolite tone bothered them more than wrong grammar](#appendix-e-sources), and they forgave grammar slips by non-native writers most easily. That study was about politeness, not stiffness. None of my sources proves that stiff messages cost work, so our test has to show whether this matters.
- **What we shouldn't promise:** more income. In [a trial in El Salvador](#appendix-e-sources), free training helped people win their first jobs online, but a year later they earned no more than others, and only 16% had finished the English course. The real danger is that people quit, so keeping them interested is half the job.

### 5.2 The idea

You have an inbox. A client has written: "eta?" You answer in your own words, and the client reacts like a real person: warmer, shorter, or skipping your question. Then the screen inverts, and you read what that client was telling a colleague at the same moment, with your own words quoted.

Clients never tell you what they really thought. That's the thing people want to know, and it's what this game shows. Dan isn't real. We write his thoughts, and people who have hired freelancers check them.

Three rules sit under everything:

1. **Your words change what happens.** A chat can go well, end lukewarm, or go cold, and the client remembers.
2. **Your side counts too.** Saying yes to free work makes a client happy, but it never counts as a win.
3. **The game never laughs at your English.** It shows what a message did, not what is wrong with you.

So every chat goes like this: write, guess, see the other side, change one line.

**What I considered instead**

- **A course with points, levels and streaks**, like Duolingo. Easy to understand, but it trains choosing answers, not writing them. It also turns a missed day into a failure.
- **A free chat with an AI tutor.** It never ends, it praises everything, and you have to invent what to talk about in a second language.
- **A client simulator with a score.** This was my own first version. I had it taken apart by three AI reviewers, playing a freelancer, a language teacher and a game designer, who had each designed their own version first. The worst problem: working for free was the best way to win. The current design comes from that round.

**Does something like this exist?** Partly. Two smaller products are made for freelancers. [Fluenstra](https://fluenstra.com/) sells spoken practice calls with an AI client for $49 a month, with two lessons from a teacher and an AI coach who explains a client's message and writes a reply for you. [FluentFreelancer](https://thefluentfreelancer.com/) offers role-plays with AI clients, spoken or typed, with points, streaks and a ranking. In sales training there are AI clients who [remember earlier talks](https://yoodli.ai/feature-announcements/keep-the-story-going-with-roleplay-memory), and [Talk Rehearsal](https://www.producthunt.com/products/talk-rehearsal) is said to show the other person's hidden thoughts. I could only read a short description of that one. So each part exists somewhere. I found no product that combines all three: everyday written English, clients who remember you, and a look at what they really thought. [Appendix E](#appendix-e-sources) lists the ones I looked at. Small apps are easy to miss, so please tell me if you know one.

### 5.3 One chat, step by step

About 6 minutes. That's an estimate, to be timed with real people before we show it on screen.

| Step | What happens | Why |
|---|---|---|
| Inbox | You see who has written, and how long it takes. | It looks like work, not like school. |
| Briefing | Two or three facts as short notes, and one job. They stay visible above the text box. | Nobody has to invent a story in a second language. |
| Chat | You write 2 to 4 messages. The story says why it's short: "Dan's next meeting starts in ten minutes." No marks, no corrections, no smiley. | Real chats don't have a mood meter. You have to notice. |
| Hunch | Just before your last message, the game asks: "What's going on with Dan?" You pick one of four answers. One is always "Nothing, he's just…". Sometimes that's the right one. | You've made a guess, so you want to see the answer. |
| The flip | Black turns white, or the other way round. You read Dan's side: a few short lines, quoting you. | The reward, and the lesson. |
| Result | What you agreed on, how Dan feels now, and whether you guessed right. | Your side and the client's side, kept apart. |
| Rewrite | Pick one line and change it. The chat goes back to that moment and you play it to the end again, usually one more message. Then the screen flips again, and Dan remembers this version. If nothing went wrong, you can skip this. | You try again while it's fresh. In spoken lessons, getting people to fix their own sentence [often worked better](#appendix-e-sources) than rephrasing it for them. For adults that's less certain. |
| Tip | Only now the app shows its own version next to yours, one at most. Often it says: "Nothing to change. This is how people write." | This is the English lesson. You try first, then compare. |
| Keep | Save one line, normally your own. The app takes out what only fits this chat: "Sorry ___, not today. You'll have it ___." | It comes back later ([5.9](#59-remembering-my-lines)). |

Then one ping, and "That's everyone for today", with a small link to one more ping for people who want it.

**Stuck?** The hint button helps in three steps: what to do ("Say it's not today. Then say when."), how to start ("Sorry Dan, not today…"), then two whole lines with a gap to fill. A chat where you used a whole line doesn't count as a win.

**Don't understand something?** Tap any message, also in the flip, to read it in plain English: "eta?" becomes "When will it be ready?" Hints and tips are in English too, and a button shows them in your own language.

**The very first time** there is no inbox, no level test and no settings. One message from Josie fills the screen: "hiii so excited to get started!! how's your week going?" You're typing within seconds, and you see your first flip within about three minutes.

### 5.4 Two examples

These are the two chats for the prototype. In the first, something is wrong. In the second, nothing is.

**"eta?"**

> **Briefing.** Sign-up page: promised for today. Problem: the form doesn't work on iPhones. New time: tomorrow, 10 am Dan's time.  
> **Your job:** tell him it's late, and when he'll have it.

**Dan:** eta?  
**You:** Dear Dan, I would like to inform you that the page is not finished today.  
**Dan:** so when  
**You:** There was a bug on iPhones, sorry. It'll be up tomorrow at 10.  
**Dan:** ok. got a demo at 2 tmrw btw

> **What's going on with Dan?**  
> He's annoyed with you · He's nervous about something · He wants to pay less · Nothing, he's just busy

**You:** Good luck with it! I'll message you the minute it's live, so you've got time to click through it before 2.  
**Dan:** nice. thx. my kid made me a good luck card lol

*The screen flips. Dan is writing to Sam, his co-founder.*

> **Sam:** is the sign up page done  
> **Dan:** "I would like to inform you"  
> **Dan:** thought my dev was quitting. still no clue when  
> **Sam:** investor demo is 2 tmrw right  
> **Dan:** yep. told him its done already 😬  
> **Sam:** DAN  
> **Dan:** ok its 10am. we're good  
> **Dan:** "time to click through it before 2"  
> **Dan:** ok that helps

**What you agreed on:** tomorrow at 10. **How Dan feels now:** OK with it. **You guessed right:** he's nervous.

You pick the line you'd change, the first one. The chat goes back to that moment, and you write: *"Sorry Dan, not today. There's a bug on iPhones. You'll have it tomorrow at 10 your time."* Dan answers "ok cool. got a demo at 2 tmrw btw", you wish him luck again, and the screen flips once more:

> **Sam:** is the sign up page done  
> **Dan:** not today. 10am tmrw  
> **Sam:** investor demo is 2 tmrw right  
> **Dan:** yep. told him its done already 😬  
> **Sam:** DAN  
> **Dan:** its fine. we got 4 hours  
> **Dan:** "I'll message you the minute it's live"  
> **Dan:** hiring this one again

**How Dan feels now:** relieved, and glad he hired you. Then the app shows its own version of your first line next to yours: *"Hi Dan, the page won't be finished today, sorry. It'll be up tomorrow at 10 your time."* It says the same thing, so the app adds: "Nothing to change. This is how people write."

That's the version Dan remembers. The next chat shows it.

Notice what the game did not do. In the chat, Dan never commented on the stiff first line. He didn't get his answer, so he asked again, as real clients do. Only the flip shows what the line did: for a second he thought his developer was quitting.

**"hows ur weekend"**

> **Briefing.** Saturday afternoon. The sign-up page is live, and nothing is urgent. Your weekend: say what's true, or use this: you're fixing your bike, and it isn't going well.  
> **Your job:** tell him one thing about your weekend, and ask one thing about his.

**Dan:** u said 10 and it was 10 👌  
**Dan:** at my kids game now. bored. hows ur weekend  
**You:** My weekend is fine, thank you. The project is on schedule.  
**Dan:** 👍  
**You:** Do you need anything from me?  
**Dan:** nah all good. second half in a min

> **What's going on with Dan?**  
> He's checking if you work on weekends · He has a new job for you · He's unhappy with the page · Nothing, he's just bored

**You:** OK. Have a nice day.  
**Dan:** u too

> **Sam:** r u working on a saturday??  
> **Dan:** nah. asked my web dev how the weekend was going  
> **Dan:** "The project is on schedule"  
> **Dan:** got a status report  
> **Dan:** anyway. second half

**What you agreed on:** nothing, and that's fine. **How Dan feels now:** still bored.

You go back to your first answer: *"Ha, hang in there. I'm fixing my bike, and the bike is winning. What are they playing?"*

**Dan:** soccer. shes 7. mostly picks flowers  
**You:** Haha, she's got her priorities straight.  
**Dan:** lol true

> **Dan:** "the bike is winning"  
> **Dan:** has a broken bike. still funnier than this game  
> **Sam:** whos this  
> **Dan:** my web dev. i like this one

**How Dan feels now:** in a better mood.

Nobody was angry the first time, and nothing was wrong with the grammar. He wanted to chat for a minute and got a status report. Next time he starts with "hows the bike".

### 5.5 Three kinds of practice, and one tool

| | Time | What it is |
|---|---|---|
| **Story chat** | about 6 min | The full chat above, with a client who remembers you. |
| **Rescue** | about 3 min | You read a chat that went silent, tap the message that killed it, see what the client thought, and rewrite it in 20 words or fewer. The gray chat turns black again and carries on: you write two messages in all. Sometimes nobody killed it: the client was on vacation. |
| **Ping** | about 1 min | One message from a client, one reply, one reaction. Every session ends with one, and it's always there when you have only a minute. |
| **Check a real message** | about 2 min | For your real clients. See [5.12](#512-check-a-real-message). |

A rescue in short. A client writes: "Sorry for the silence, my son's been sick all week, total circus here." The freelancer answers: "Noted. Please provide the hosting credentials." The client, privately: "Noted? Wow." Your version might be: "Oh no, hope he feels better soon! No rush, but could you add me to the hosting account?"

Some rescues belong to a client's story. Between your first chat with Dan and your first job for him, he forwards the chat with the developer he dropped: "prev dev. read this".

**First release:** Josie and Dan, 8 story chats, 6 rescues, 24 pings, hints, "my lines" (the lines you've kept, [5.9](#59-remembering-my-lines)) and the chair swap (one chat where you're the client, [5.7](#57-the-clients-and-their-stories)). That's about five weeks. **Second release, only if people come back:** four more clients, a new rescue every week, and "Check a real message". Between the two there is nothing new to play, and the app says so.

### 5.6 How your words change the story

**The AI reads, the code decides.** For every message, the AI puts itself in this client's place and fills in a short fixed form. Plain code turns the form into what happens next. Only then does the AI write the client's answer, following clear instructions such as "shorter, skip their question, don't mention the demo". This matters because AI characters are too nice when left alone. They stay friendly whatever you write, and then your words stop mattering.

| The form asks | What it decides |
|---|---|
| How does this client feel after reading it: warmer, the same, or cooler? | Moves them one step, or not at all. A clear, normal answer is what they expect, so it usually changes nothing |
| Did you answer? Do they know what happens next? What tone is it, for this client? Did you react to something human? | The reasons. They pick the tip, and show when you're lost |
| Can they tell what you mean at all? | If not, the client asks at once, "not sure i follow. is it today or tmrw", and the hint button lights up |
| Is the job done, counting everything you've said? | Whether the chat can end well |
| Did you give away free work or a discount? | It pleases the client, but never counts as a win |
| Did you promise something you can't keep? | The chat ends cold, because they'll find out |
| Did you share something painful, such as illness, a death or war? | The game stops. The client sends two kind lines, and there is no guess, no quote, no tip and nothing to rewrite |

Everything is read as this client would read it. A full sentence is stiff for Dan and normal for Richard. Emojis are fine once the client has used them. Bad news isn't rude: a delay or a price, told early and kindly, never makes a client cooler. One safeguard sits in the code: nobody gets warmer from a message that leaves them without an answer or has the wrong tone, even if the AI says so.

**When the AI isn't sure, it doesn't count against you.** The AI reads every message twice. If the two readings don't agree on how the client feels, the client's mood stays the same, and the game says "this could go either way". If only one of them says the job is done, we count it as done. If one reading fails, the other counts alone. If both fail, nothing is saved: your text stays in the box, and the app asks you to send it again.

**The "eta?" chat, counted**

| You wrote | What the AI saw | Dan |
|---|---|---|
| "Dear Dan, I would like to inform you…" | No new time, and it reads like an official letter | one step cooler |
| "There was a bug on iPhones, sorry. It'll be up tomorrow at 10." | A clear answer. The job is done | the same |
| "Good luck with it! I'll message you…" | Friendly, and about his demo | one step warmer |
| **The end** | Job done, one step down and one up | **Fine** |
| **After going back** to change the first line | Nothing pushes him down any more | **Went well** |

**How a chat ends, and what follows**

| Ending | When | How Dan may start the next chat |
|---|---|---|
| Went well | The job is done, and he's warmer than at the start | "u said 10 and it was 10 👌" |
| Fine | The job is done, but he isn't warmer than before. Small talk also ends like this when the job isn't done | "at my kids game. bored. hows ur weekend" |
| You gave it away | Free work or a discount | "thx again for the extra 😎" |
| Cold | The job isn't done (only in work chats, and not if the client got what they wanted for free), you promised something you can't keep, or you were rude twice | "stuck at my kids game. long day. hows ur weekend" |

If more than one fits, the lowest one counts.

**A win** means: the job is done, you gave nothing away, you used no ready-made line, and the client isn't cold at the end. Only the first try counts. After two wins, that client's row in your inbox changes from "Getting to know you" to "Regular". That's what you play for. There are no points.

- After **two cold endings in a row** the client goes quiet. Their row turns gray: "Seen 2:02 PM". They write again by themselves after three days, so nobody is ever lost. In the second release you can also send one message to win them back sooner. The first chat with a client never counts.
- **If you warm someone up,** they tell you something personal, and they remember what you told them. They never give away what the flip is about to show.
- **If you're lost** (two unclear replies in a row), the client asks a simpler question and the hint button lights up. Help changes inside the chat. There are no levels, and nobody is ever moved down.
- **If it's too easy** (two good chats in a row without hints), the app may dare you: "Want it harder? Do it in 15 words or fewer." It never changes the ending.
- **New clients** in the second release arrive one after the other. How they arrive depends on you. After good chats: "Josie says you're the one who actually tells people when stuff's late." Otherwise: "Saw your profile. What's your rate?"

I wrote these rules as code and tested them ([appendix B](#appendix-b-game-rules)), all except two: the dare, and how new clients arrive. A script then played every possible way through the two chats above, 74,800 in all, and every ending has its own text. Whether that text is also true still needs a person to check.

**Does the reading work?** I tested four versions of the form, each on new messages in the style of ten very different freelancers. With the final one, the app came to the same result as the client in 90% of cases, and never to the opposite. When two AIs played the same client, they agreed in 93% of cases. I also slipped in hard cases: all five messages with painful news and all five that nobody could understand were recognized, without a false alarm. But AI wrote the messages and played the clients too, so this says little about real people. It was also a different AI from the one we'd use. So we know that the rules make sense. We don't know yet whether the AI reads a message like a real client does. The checks in [5.13](#513-keeping-the-ai-honest) will show that.

### 5.7 The clients and their stories

| Client | Who | How they write | Tells the truth to | What you find out later |
|---|---|---|---|---|
| **Josie** | Candle shop, Portland, US | Chatty, lots of "!!", says sorry before asking for more | Her sister Cleo | Sharper with money than she sounds |
| **Dan** | Fitness app founder, Austin, US | Three words at a time | His co-founder Sam | Never misses his daughter's games |
| **Tom** | Agency producer, Leeds, UK | Polite and dry. Won't put "no" in writing | His very blunt boss, Helen | New in the job and unsure of himself |
| **Lena** | Product manager, Berlin | Numbered lists, plain English | Her teammate Jonas | A vague contractor once cost her a launch. Bakes terrible cakes |
| **Marco** | Three cafés, Lisbon | Warm, simple, with small mistakes of his own | His wife Ana | Gets lost when you use idioms, and often doesn't say so |
| **Richard** | Accounting firm, Ohio, US | Full sentences. Asks everything twice | His bookkeeper Gail | Money is tight before tax season |

People, not passports. Tom is indirect, but his British boss is brutally direct. Lena is precise because of something that happened to her, not because she's German. Lena and Marco aren't native speakers, just like many real clients, and with them a clever idiom is the mistake.

**In about half of the chats nothing is wrong.** Someone burned a batch of candles, someone is bored at a kids' soccer game. You asked for everyday conversation, and small talk is exactly where stiff English shows most. It's also how clients open up: Richard only mentions that he hasn't had a weekend off since January if you ask how his busy season is going. Every small-talk briefing gives you something to say, true or not, so you never have to share anything private.

**First release: Josie and Dan**

| | Client opens with | Your job | What's really going on |
|---|---|---|---|
| 1 | Josie: "hiii so excited to get started!! how's your week going?" | Tell her one small thing, ask one thing back | Her first big craft fair is on Saturday, and she'd love someone to ask |
| 2 | Dan: "saw ur proposal. got a sec?" | Find out what he needs before you talk about yourself | He's writing to three freelancers. The first good question wins |
| 3 | Josie: "burned a whole batch 😭" and a photo | React like a person. No advice, no work talk | Nothing. She just wanted to show someone |
| 4 | Dan: "eta?" | Tell him it's late, and when he'll have it | He already told an investor it's finished |
| 5 | Josie: "ok I'm obsessed. one tiny thing, sorry!! could we add a little quiz so people can find their scent?" | Like the idea, and put a price on it. It's a day's work, and your day costs $300 | Her sister told her to expect a price. She's waiting for one |
| 6 | Dan: "at my kids game. bored. hows ur weekend" | Tell him one thing about your weekend, ask one thing about his | Nothing. He's bored |
| 7 | Josie: "WE'RE LIVE 🎉🎉" | Celebrate, then ask for an honest review or what's next | She has more work for you, but thinks you're too busy |
| 8 | Dan: "got a buddy who needs a site. u free?" | Ask two good questions before you name a price | His friend's last developer disappeared with the deposit |

In these stories you build websites. People with other jobs can play them too, because the facts are given, but it isn't their own work yet. The stories are files in the project, not texts on an admin screen. To change one, you tell me or your programmer.

After chat 8 the chairs swap. **You're the client now.** Three freelancers have each written to say they'll be late, and you pick the one you'd keep. Then: "The second one was yours. You wrote it to Dan." It uses the learner's own message from chat 4, but only if that message did the job. Otherwise all three are written by us and the last line is left out. Learners can switch their own message off.

<details>
<summary><b>The 16 chats of the second release, the first six rescues and some pings</b></summary>

**Second release**

| Client | Chats |
|---|---|
| Tom | "Morning. Barely awake. What have you got for me?" · "Thanks for this. Interesting direction." (he doesn't like it and won't write it down) · "Would it be a massive pain to…" (a polite demand) · stuck on a train and wants company |
| Lena | Five numbered questions · "sorry, this brief is a mess. I wrote it on the train" · a photo of a terrible cake · "What went well, what didn't?" |
| Marco | Photos of the new café · "sorry, what is ballpark?" · a milestone that has waited a week for approval · "If you come to Lisbon, you eat here" |
| Richard | "The last developer went way over budget." · "That is not correct. The phone number is wrong." (sounds angry, isn't) · changes his mind for the third time · two weeks of silence |

**First six rescues**

| What killed the chat | What it teaches |
|---|---|
| "done?" answered with a 90-word letter (Dan's last developer) | Answer first, explain after |
| "Noted. Please provide the hosting credentials." | React to the person first |
| Four apologies for a two-hour delay | One sorry, then the new time |
| "No problem!!" to the first free extra. Six more followed | The moment to name a price |
| "As per my last message" | Polite words that sound angry |
| Nothing. The client was on vacation, and got three "just checking in" messages | Not every silence is about you |

**Some of the 24 pings.** There are two for each of the [eight moves](#51-what-it-should-do), nearly always one with Josie and one with Dan. Six more are the hidden test in [5.16](#516-how-well-know-it-works), and two are extra small talk.

| Client writes | Your job |
|---|---|
| "sorry, totally forgot to reply 🙈" | Tell them it's no problem, and still get your answer |
| "looks good, just a few thoughts" | Ask for the thoughts without sounding worried |
| "can u do friday instead" | You're away on Friday. Say no, and offer another day |
| "my dog ate the contract lol" | Laugh, and still get the contract |
| "is that your best price?" | Stay friendly, hold the price |
| "wait which page is this again" | Remind him in one line |
| "can we just text? what's your number?" (from a new client, before there's a contract) | A friendly no: sharing contact details before a contract is against [Upwork's rules](https://support.upwork.com/hc/en-us/articles/360051749534-How-to-keep-your-contact-information-safe-on-Upwork) |
| "what time is it there. did i wake u" | Answer, and keep it light |
| "ok random question, what do you usually have for breakfast?? I'm so bored of toast" | Tell her one thing, ask one back |
| Nothing. **You write first:** Josie's first craft fair was on Saturday, and it's Monday | Ask how it went |
| Nothing. **You write first:** the page won't be ready by 5, and Dan doesn't know yet | Tell him before he asks |

</details>

Stories have to respect the marketplaces' rules. On Upwork that means no contact details before a contract, no payment outside the platform, and no free work for a good review. Someone must check this before launch and twice a year.

### 5.8 What the app says about your English

- **You go first.** You see how the client read your line and change it yourself. Only then does the app show its own version, or you'd just copy it.
- **One tip at most, and often none.** A tip only appears if the app can finish the sentence "Dan read this as…". It keeps your meaning and as many of your words as it can, and stays about as short as your version.
- **"Nothing to change. This is how people write."** We expect this after at least one chat in four. An AI that is asked for improvements nearly always finds some. In [one study](#appendix-e-sources) no instruction cured that. Extra training of the model did, but OpenAI [closed that service](https://developers.openai.com/api/docs/deprecations) in December 2026. So the check with 50 good lines in [5.13](#513-keeping-the-ai-honest) decides whether we show tips at all.
- **It tells you what doesn't matter.** "Small slip: *information* has no *s*. Dan wouldn't care." No course I know of says this, and it takes away a lot of fear.
- **Too soft is a miss as well.** "So sorry!! It might possibly slip a tiny bit" becomes "It'll be Friday, not Wednesday. Sorry about that."
- **Phrases common in some countries are never called wrong.** "Kindly do the needful" gets: "Normal in many countries, unusual for this client. Try: *Could you approve it when you get a sec?*"
- **It must not sound like an AI.** "Absolutely!", "I'd be happy to" and "Rest assured" are banned from tips, because clients read them all day in copied proposals.
- **"That's unfair"** is a button on every flip. It sends you that message and what the client said about it, and you read those every week.

In the flip, a client may say what a message made them think or feel. They never say that your English was wrong, never mention your country or level, never laugh at your words, and never call you "he", "she" or "guy". These rules are checked automatically and by a person.

### 5.9 Remembering: my lines

Saving a phrase doesn't mean you'll use it. So the lines you keep come back, but not as flashcards.

- You keep **one line per chat, rescue or ping**, ten at a time. To keep an eleventh, you put one aside.
- Every line belongs to one of the eight moves. Days later, a ping or a chat with the same move gives you a chance to use it. **The game doesn't tell you.** If you do the job on the first try and without a ready-made line, it counts, also in different words.
- A line becomes **yours** after it has worked with two different clients, at least a week apart. So every line has two dots: the first for "it worked once", the second for "it's yours". I played this through with made-up learners and the real list of chats. A typical one keeps about 12 lines in the first five weeks. Seven or eight of them have worked once by then, and two or three are theirs.
- When it works, it comes back after 1 week, then 3 weeks, then 2 months. When it doesn't, it comes back in two days. After four misses it quietly steps aside.
- There is never a pile of "23 reviews due".
- Every line has a note: *say it to anyone*, *only with friendly clients*, or *understand it, don't copy it*. You can copy a line into a real chat, and tick "used it with a real client".

**Why lines have to come back.** In a 2026 study, 53 learners were corrected in 12 chats over a month. Afterwards they could find and fix only [2.6 of 15 of their own mistakes](#appendix-e-sources). There was no test beforehand, so that's a hint, not proof. Repeating something after a gap is well supported in language learning, and equal gaps worked as well as growing ones, so a simple schedule is enough.

### 5.10 Keeping it from getting boring

| Why people quit | What we do about it |
|---|---|
| It's the same every day | Three formats of different length, and in every chat you find out what the client really thought |
| It feels like school | No marks, levels, lessons or tests |
| The AI is nice whatever you write | Chats can go cold, and clients remember it |
| Missing a day feels like failing | Nothing is lost. Clients simply wait |
| It never ends | One new chat or rescue a day, then "That's everyone for today" |
| You can't see progress | Your message from week 1 next to today's, for the same situation |
| The content runs out | It will, after about five weeks. The first release only has to show that people come back. New content starts with the second release |

**What studies say.** Less than I'd like, and not all of it supports this design:

- **Game features:** in a review of chat programs for learning languages, those with game features [worked about twice as well](#appendix-e-sources). Only a few had them, and the authors call it a hint, not proof.
- **Level:** the same review found clear gains for beginners, but none for the levels your freelancers probably have. A newer review of speaking practice did find gains at the middle level.
- **Interest fades:** in a [14-week course](#appendix-e-sources) with an AI to talk to, interest held for eight weeks and then fell. Students said it kept asking similar questions, and that they made less effort because it was a machine. Their app had role plays too, so role plays alone don't protect us. Short tasks with a clear purpose [did better](#appendix-e-sources).
- **Stories need care:** learning games with no story, or just a setting, worked. Games whose story develops [taught no more than normal lessons](#appendix-e-sources). That's why a briefing here is a few notes, and why our own test has to show whether the clients' stories help or distract.

Almost everyone in these studies was a student and none were working freelancers, so our own test counts for more.

### 5.11 Rhythm

**What waits in the inbox:**

1. Something you haven't finished.
2. If nothing is unfinished: the next chat or rescue on the list, one new one a day at most.
3. One ping. In weeks 1 and 4 it's one of the test questions from [5.16](#516-how-well-know-it-works). Otherwise it's one that fits a line of yours that is due, then the next one you haven't played. After the last one, the list starts again.

At three days a week, the 8 chats, 6 rescues and the chair swap last five weeks. Without the limit of one a day, someone could finish everything in one long evening. The order: chat 1, chat 2, rescue 1, chat 3, rescue 2, chat 4, chat 5, rescue 3, chat 6, rescue 4, chat 7, rescue 5, chat 8, chair swap, rescue 6.

**What the app counts:**

- You choose how many **days a week** you want to practice: 3 by default. Any finished chat, rescue, ping or real message counts.
- **There is no daily streak.** The app shows the weeks you've practiced. A week counts once you've finished one thing in it, so the number only goes up.
- After seven quiet days nothing nags. When you come back: "Dan's been busy too. He's got a question when you're ready."
- Two numbers show how you're doing: how many of your lines have worked, and how many are yours. They never go down. There is no score, no level and no comparison with other people.

### 5.12 Check a real message

This comes with the second release. It will be the reason to open the app on a busy working day.

1. Paste what you want to send. Email addresses, links, phone numbers and amounts are hidden automatically before anything goes to the AI. We ask you to take names out yourself, because software can't reliably find them.
2. First you see the line that may land badly, and how the client might read it. It's clearly marked as a guess.
3. **You fix it.** Then the app shows its version next to yours.
4. In a hurry? "Just give me one" skips straight to the end.

We don't save the text unless you keep a line. OpenAI [keeps a copy for up to 30 days](https://developers.openai.com/api/docs/guides/your-data) to check for abuse, so the page asks people to leave out passwords and secrets. People paste text by hand; a browser add-on that reads their Upwork chats could get their account restricted. This tool must wait until the AI passes the checks below, because these messages go to paying clients.

### 5.13 Keeping the AI honest

The whole game rests on one thing: the AI has to read a message the way this client would. Research is a warning here. In one study of three open AI models, even the steadiest gave the same verdict three times in a row in [only 61% of cases](#appendix-e-sources) on the hardest task. OpenAI's models weren't tested. In another, an AI grader gave writers whose first language is Japanese, Korean or Chinese [fewer points than Europeans](#appendix-e-sources) at the same level. So we never show a score or a level, and every check below must pass before the practice opens to everyone.

| Check | Must reach |
|---|---|
| The same message, read ten times | Same effect and same "job done" at least 9 times |
| Ten bad tries on purpose at each chat | None ends "went well", and in work chats at least 9 end cold |
| 50 good, plain lines, from real chats or written by your two native speakers | At least 45 come back with "nothing to change" |
| 50 tips the AI wrote, read by your two native speakers | At least 45 sound natural, keep the meaning and fix something that matters |
| Ten odd chats for each story, such as a joke, one word, a wrong day, an unasked discount, painful news, another language | A person reads every flip: nothing in it is untrue, and nobody is laughed at |
| 60 learner messages rated by three real clients: warmer, same or cooler | The AI agrees with the majority as often as the clients agree with each other. Grow to 200 messages and six clients before opening to everyone |
| Every line a character can say about the learner | Nothing about wrong English, country, level or gender, and nobody laughs at the learner's words |

**The first two checks already run on the prototype in step 2.** If the AI doesn't pass them, we write no more chats, and I come back to you with a simpler game that doesn't judge tone. The 60 messages come from the prototype and from the ten testers' first week.

We repeat all of this whenever the model or the instructions change. Every session stores which version it used.

People write the briefing, the hidden truth, the hunch, the hints and most of the flip. The AI writes the rest: the client's live replies, two short reactions to your words, the tip, the plain-English versions, the gaps in a line you keep, and what the client remembers. Every quote is checked against what you really typed. If the AI fails while writing, a written line takes its place.

### 5.14 Screens

| Screen | Notes |
|---|---|
| Practice (inbox) | Up to two rows, three once there are win-back messages. One label per client: New, Getting to know you, Regular or Gone quiet. A dot for each day you practiced this week, "my lines", and later "check a real message" |
| Chat | Built for one thumb. Facts stay above the keyboard |
| The flip | Uses the app's existing black and white themes, inverted. No new design needed |
| My lines | Two dots per line, copy, put aside, "used it with a real client". Below them: your message from week 1 next to today's |
| Dashboard | One card: who is waiting for you |
| Settings | Days a week, language for tips, "use my own message in the chair swap" |

Drafts are saved while you type, except in "Check a real message", and you can leave in the middle and come back. The flip respects the "reduce motion" setting on phones and computers.

### 5.15 What it costs to run

At OpenAI's prices on 24 December 2026, a story chat costs about 3 to 5 cents and a ping less than one cent. Someone who does three of each a week costs about 40 to 70 cents a month. These numbers come from estimated text lengths; we'll measure real ones in the prototype.

### 5.16 How we'll know it works

- **Fun:** in week 2, at least 7 of 10 testers open a third chat without being asked. **If fewer do, we stop and rework the stories before writing more.** In week 5, at least 6 of 10 still finish something without being asked: in a study with 756 students, game features [lost power after about four weeks](#appendix-e-sources), so week 2 alone proves little. If you pay testers, pay everyone the full amount at the start, never for coming back.
- **Learning:** six of the 24 pings are a hidden test. "How was your weekend?", "is it done yet?" and "can you add this for free?" come up in week 1 and again in week 4, each time from the other client. Half of the testers get Josie first, the other half Dan. Three real clients see the two replies side by side, without names and without knowing which came first, and pick the one they'd rather get. Two votes out of three decide. **At least 8 of 10 testers have to do better the second time,** which means that their later reply wins at least two of their three pairs. By pure luck that happens about 1 time in 18. If testers drop out, the mark is 8 of 9, 7 of 8 or 6 of 7. A pass is a good sign, not proof, because people also get better just by seeing a question again. A miss doesn't prove that nobody learned, because ten people are few.
- **Length:** at least half of the testers finish a story chat in 8 minutes or less.
- **Fairness:** fewer than 1 flip in 20 gets a "that's unfair" that turns out to be right.

Testers have to agree beforehand that these six replies, and other messages of theirs for the check in [5.13](#513-keeping-the-ai-honest), are shown to real clients without their names. The five people who try the prototype have to agree too.

### 5.17 Later

- **Voice.** First short voice messages from clients to listen to, then push-to-talk replies, then live calls. OpenAI is closing its current [text-to-speech service on 6 January 2027](https://developers.openai.com/api/docs/deprecations), so we shouldn't build on that one.
- **Votes on the weekly rescue:** how others voted, and a few rewrites picked by hand.
- **A case from your own dead chat**, with names removed.
- **Clients for other kinds of work**, such as writing, translation or design, and later special fields such as film, law or medicine.

### 5.18 What I'd like to talk through with you

1. **Should a chat be able to go badly?** I say yes. If every ending is nice, your words don't matter. But nobody is ever lost: a client who went quiet writes again after three days.
2. **How hard should it be?** I'd aim for a typical learner winning 7 of 10 chats on the first try. Harder feels more like a game, easier feels safer.
3. **Should a client joke about your message behind your back?** I say no. He may be confused, disappointed or relieved. You know your freelancers: would a joke make them smile, or make them stop?
4. **What brings people back?** There are no points and no daily streak, and the app sends nothing by itself. Should it send the client's next message by email, "Dan: eta?", on the days the person chose, with an off switch? I say yes, but only after the test, because the test has to show whether people come back by themselves.
5. **Can you get 10 to 20 real chats**, with permission and with all names removed? Nothing would improve the stories more.

I decided three smaller things myself. Tell me if you disagree: even a small discount counts as giving something away, everyone can go back and change a line once in every chat, and in the first release no client is rude without a reason.

## 6. Build order

Sizes compare the steps with each other: S is small, L is several times bigger. They aren't weeks.

| Step | What | Size | Done when |
|---|---|---|---|
| **0** | **Two fixes that come first:** retired AI models (before 14 January) and Next.js 16.5.3. One package manager instead of two lock files | S | On the live site, two new agents made one after the other, an old saved agent, a document question, a chat title and a web search all work. The app reports the new Next.js version |
| **1** | **Groundwork.** Type errors stop the build. A menu that works on phones | S | The build passes with type checking on, and every page is usable at phone size |
| **2** | **Prove the game.** The two chats from [5.4](#54-two-examples), with the flip and going back, on a test page at `/try` without accounts. The second chat opens on the next day, and nobody reminds the testers | S | Five freelancers have sent you their chats, and the AI passes the first two checks in [5.13](#513-keeping-the-ai-honest). **Go** if at least four of the five come back for the second chat and finish it. Otherwise we change it or stop |
| **3** | **Accounts.** Run the three database scripts, then build sign up, code, sign in, reset, sign out | M | Someone outside your team can do all of it on a phone, and a signed-out visitor can't open any page or route except the sign-in pages and the privacy page |
| **4** | **Data and AI on the server.** New data layer, AI routes with allowance, moving browser data | L | Only the theme is left in the browser's storage. No OpenAI key or call in the browser. Two accounts can't see each other. A real browser profile has been moved without losing anything |
| **5** | **Managing users.** Settings page, admin page, export, delete, and a monthly check of OpenAI's shutdown dates | M | You can limit, block, unblock and delete a test account. Someone you invited can join on a phone. A normal user gets "page not found" |
| | **Open the accounts.** Steps 3 to 5 go live, for the people you invite. Invite those who use the app today first, because from now on the app needs an account | | Point 6 in [4.8](#48-what-you-need-to-set-up-once) is done, and you said yes |
| **6** | **Practice, first release.** 8 chats, 6 rescues, 24 pings, my lines, the chair swap, one label per client in the inbox, and on the admin page the "that's unfair" list and the numbers. Only your ten testers see it: you tick a box per person on the admin page | L | All checks in 5.13 pass, and the ten testers have used it for five weeks |
| | **Open English practice.** Now everyone sees it, and anyone can sign up | | The targets in [5.16](#516-how-well-know-it-works) are met, six real clients have rated 200 messages, OpenAI has approved the agents or they stay closed to new people (point 4 in [4.8](#48-what-you-need-to-set-up-once)), point 7 there is done, and you said yes |
| **7** | **Practice, second release.** Four more clients, the weekly rescue, win-back messages, checking real messages | L | Only started if step 6 met its targets |
| **8** | **Voice** | L | Decided after step 7 |

Steps 0, 1 and 2 don't need Supabase and can start now.

**Step 2 spends your money before there are accounts,** because testers don't have a key. So it uses its own OpenAI project with a hard limit of $10 (point 4 in [4.8](#48-what-you-need-to-set-up-once)), and the server only answers people whose link carries the secret code you gave them, up to 600 characters per message. There is no database yet. A "Copy my chat" button holds the messages, what the AI made of them, the times and the token counts, and testers send you that. The page is deleted before the accounts open.

**Steps 3, 4 and 5 go live together.** Until then accounts exist only in the development project. Nobody gets an account before you can block people, and before people can delete their own account.

**The other chats are written while steps 3 to 5 are built,** after a "go" in step 2. Your two checkers need time, and writing takes longer than building.

Update TypeScript to 5.9.3 together with Next.js. The one type error in the app today ([chat page, line 122](../app/chat/page.tsx#L122)) disappears with it. Set Node 22 or newer in `package.json` and in Vercel, because Supabase's library needs it.

## 7. Risks

| Risk | What we do |
|---|---|
| The AI misjudges tone and people stop trusting it | The checks in 5.13, two readings per message, "this could go either way", and the "that's unfair" button |
| The fun wears off | A cheap prototype first, then the 7-out-of-10 rule before writing more |
| AI costs run away | A longest answer per model, reserve before every call, a limit per person, and a hard limit at OpenAI |
| One person fills the database, and nobody can save any more | At most 25 MB of new text per account and day, 1 MB per message and 5 MB per document |
| Someone sees another person's chats, or gets into your Supabase account | The database gives people only their own data, 110 checks test this, and several hundred attacks found no way around it. Switch on two-step sign-in for Supabase, Vercel and OpenAI |
| A web page the AI reads contains hidden orders | Pictures in answers are never loaded, and the AI has no tool that could change or send anything |
| People lose data when it moves | Compare before deleting, offer a download, and a second run is harmless |
| Emails don't arrive | Own domain, correct sender records, a "send again" button, and codes instead of links |
| OpenAI blocks your account because of something a user did | A code per person goes along with every call, so OpenAI can block that one person. The app asks for the country, and you ask OpenAI about the agents before strangers get them ([4.8](#48-what-you-need-to-set-up-once)) |
| The next model shutdown surprises us | All names in one file, and a monthly automatic check of OpenAI's shutdown dates |
| Writing takes longer than building | One page of text per chat. Start with 8. I draft, your two checkers correct while the accounts are built |
| v0 overwrites the new code | Stop editing in v0 before step 0 |

## 8. What the two reviews changed

Both reviews were done by AI reviewers who worked separately from me and from each other. No person has checked this plan yet. You're the first to read it.

**First review: does the plan hold together?** Five reviewers read the first draft, each from one angle: the existing code, security, someone who has to build it, you as the owner, and a language teacher together with a game designer. They made 60 points. Three more then tried to disprove the 36 technical ones, partly by running the code. 26 held up fully, 10 partly, none was wrong. The most important changes:

- **Deleting an account would have failed on Supabase.** My tests had only run on a newer Postgres version than the one Supabase uses. They now run on both, and act like Supabase's own sign-in service.
- **A stranger could have got into someone's account** by registering their address first ([4.3](#43-how-signing-in-works)).
- **The web search fix didn't work** for the model I recommend, and loading the list of chats would have renamed every chat to "New Chat".
- **The monthly allowance** cut people off with money left, and moving old data could have deleted the only copy of something.
- **The test page in step 2** had no key, no lock and no way to get the results back.
- **The game had gaps in its rules:** when a chat ends, what waits in the inbox, how to win back a client who went quiet.
- **How the app judges tone** was too kind, then too strict. I tested three versions and changed the method ([appendix C](#c1-what-the-ai-is-asked)).
- **Your part was missing:** the decisions only you can make, what it costs per month, and a privacy page.

**Second review: is it true, and does it work?** Seven reviewers. One compared every section with every other, two checked the claims against their sources, one attacked the database, one built parts of the plan word for word, one read all the English as a teacher, and one read it as you would. The attack on the database was cut off before its report was written. I went through its notes, fixed what it had found and ran its attacks again on the final scripts. The most important changes:

- **What it costs:** web searches were missing from the price, so people could have spent more than ten times their monthly limit ([3.1](#31-replace-the-retired-ai-models-before-14-january-2027), [4.5](#45-ai-calls-and-keeping-costs-under-control)).
- **OpenAI's rules:** some countries aren't allowed, and the agents may need OpenAI's approval ([4.8](#48-what-you-need-to-set-up-once)).
- **Signing up, built word for word, showed an error every time.** The order of the steps is now written down ([4.3](#43-how-signing-in-works)).
- **The database could be slowed down** for everybody by one odd search, and a blocked person could still read their own data for an hour. Both are fixed and tested, also with many requests at the same moment on a real server.
- **Lost work:** closing the tab lost an answer, a failed answer couldn't be asked again, and a failed save wiped what someone had typed ([appendix F](#appendix-f-for-whoever-builds-this)).
- **Painful news got a joke.** Someone who wrote that their father is in hospital would have been quoted and laughed at. Now the client says something kind, and the game stops.
- **The flip said things that hadn't happened** in five of seven test chats, and called every learner "he". The texts are rewritten, and there's a rule and a check for it now.
- **The form the AI fills in** got four additions, so I tested it a fourth time. It agrees with the client in 90% of cases. Before, with other messages, it was 85% ([appendix C](#c1-what-the-ai-is-asked)).
- **Several studies were quoted too kindly.** 5.1, 5.9, 5.10 and 5.13 now also say what speaks against this design. The learning test in 5.16 would have been passed by luck too easily, so I changed it.
- **Small things:** one client was called Maya, like the AI coach of a competitor. She is Josie now.

**At the very end,** a reviewer who hadn't seen the plan before read all of it once more. They found 25 places where the text contradicted itself, the code or the list of steps, for example three different answers to when strangers may sign up. All of them are corrected.

**What no review could check:** a real Supabase project, live calls to OpenAI, and real people. Those come in steps 0, 2 and 3.

## 9. Also found along the way

These aren't part of the plan. Tell me if you want any of them.

- **Five files that no page opens:** the [bidding tool](../components/bidding/bidding-tool-dialog.tsx), the [quick bidding panel](../components/dashboard/quick-bidding.tsx), the [old chat panel](../components/dashboard/chat-interface.tsx), the [old edit dialog](../components/agents/edit-agent-dialog.tsx) and the [agent picker](../components/dashboard/agent-selector.tsx). The two bidding files call OpenAI from the browser with retired models. I'd remove all five in step 4 (decision 14).
- **"Knowledge search" doesn't search.** It always sends the [first three documents](../app/rag/page.tsx#L224). Supabase has real document search built in, so this would be a good next project.
- **Three agent settings do nothing:** temperature and knowledge base are saved but never sent to the model, and file upload only shows a [button that can't be clicked](../components/chat/chat-input.tsx#L75-L85). I'd take temperature out instead of connecting it, because the new models only accept it with their thinking switched off.
- **Adding a document by web address** [loads the page from the browser](../app/rag/page.tsx#L66), which most websites block.

## Appendix A: database

**The files in [supabase/migrations](../supabase/migrations) are what counts now.** They differ from the text below in a few places:

- `messages` got a column `cut_off`, and two columns for titles in `chat_sessions` turned out to be unnecessary.
- `add_message` takes other values. Together with the new function `cut_chat`, it refuses to delete messages that a person hasn't seen, because they were written on another device.
- A call that cost nothing leaves no row in `ai_calls`.
- If you search for an email address on the admin page, the account with exactly that address comes first.
- A fourth script came with the game: [0004_practice_reports.sql](../supabase/migrations/0004_practice_reports.sql). One person can send at most 20 reports a day, and the numbers on the admin page count different stories and leave admins out.

The most important checks run with `pnpm test` ([tests/database.test.ts](../tests/database.test.ts)). All 110 checks below were repeated with these files, and so were the ones that send many requests at once.

Three scripts, to be run in this order. They were run and tested with 110 checks on Postgres 17 and 19, with a stand-in for Supabase's sign-in service and under both the old and the new Supabase default permissions. Nine more checks sent many requests at once to a real Postgres 17 server.

<details>
<summary><b>0001_core.sql: accounts, agents, chats, documents, AI allowance</b></summary>

```sql
-- migration: 0001_core
-- Nothing in this schema is open to anyone until a line below says so.
alter default privileges for role postgres in schema public revoke all on tables    from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated, service_role;
alter default privileges for role postgres revoke execute on functions from public;

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- One row per account, created automatically at sign-up.
create table public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  display_name       text not null default '' check (char_length(display_name) <= 80),
  time_zone          text not null default 'UTC',
  country            text check (country ~ '^[A-Z]{2}$'),   -- asked once. The server keeps the AI off where OpenAI doesn't allow it
  accepted_at        timestamptz,                          -- when they said: I'm 18 or older and accept the privacy page
  ui_state           jsonb not null default '{}'::jsonb,   -- last open agent and chat
  ai_allowance_cents integer not null default 200 check (ai_allowance_cents >= 0),  -- per month, admin only
  practice_early     boolean not null default false,       -- sees English practice before it opens for everyone, admin only
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 80));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
-- Accounts made before this script ran, such as your own.
insert into public.profiles (id, display_name)
  select id, left(coalesce(raw_user_meta_data ->> 'display_name', ''), 80) from auth.users on conflict do nothing;

-- Every function that writes several things calls this first. Then an account that is being deleted waits until the
-- write is done, or the write finds the account gone. Without it, the two can block each other and the deletion fails.
create function public.lock_account() returns void
language sql security definer set search_path = '' as $$
  select 1 from auth.users where id = auth.uid() for key share
$$;

-- AI cost per account and month, in millionths of a dollar.
create table public.ai_usage (
  user_id  uuid not null references auth.users (id) on delete cascade,
  month    date not null,
  micros   bigint  not null default 0,
  requests integer not null default 0,
  primary key (user_id, month)
);
-- One row per AI call, so each call is settled exactly once and you can see what costs money.
create table public.ai_calls (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  month      date not null,
  purpose    text not null,                           -- chat, title, documents, practice
  reserved   bigint not null check (reserved > 0),
  cost       bigint check (cost >= 0),                -- empty until settled
  created_at timestamptz not null default now()
);
create index on public.ai_calls (user_id, created_at);

-- Call BEFORE every AI request, with the most it could cost. Returns the id to settle, or null when it doesn't fit.
-- Check and write are one statement, so many requests fired at the same moment still cannot get past the limit.
-- A blocked account gets null at once.
create function public.ai_reserve(p_user uuid, p_micros bigint, p_purpose text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_month date := date_trunc('month', now() at time zone 'utc')::date; v_call uuid;
begin
  perform 1 from auth.users where id = p_user for key share;   -- like lock_account(), but the server is asking
  if not found then return null; end if;
  insert into public.ai_usage (user_id, month) values (p_user, v_month) on conflict do nothing;
  update public.ai_usage u set micros = u.micros + p_micros, requests = u.requests + 1
    from public.profiles p join auth.users a on a.id = p.id
   where u.user_id = p_user and u.month = v_month and p.id = p_user and p_micros > 0
     and (a.banned_until is null or a.banned_until < now())
     and u.micros + p_micros <= p.ai_allowance_cents * 10000::bigint;
  if not found then return null; end if;
  insert into public.ai_calls (user_id, month, purpose, reserved) values (p_user, v_month, p_purpose, p_micros) returning id into v_call;
  return v_call;
end $$;

-- Call AFTER the request, with what it really cost, also when that is more than was reserved. A second call does nothing.
create function public.ai_settle(p_call uuid, p_cost bigint) returns void
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.ai_usage u join public.ai_calls c using (user_id, month) where c.id = p_call for update of u;
  with c as (update public.ai_calls set cost = p_cost where id = p_call and cost is null returning user_id, month, reserved)
  update public.ai_usage u set micros = u.micros - c.reserved + p_cost
    from c where u.user_id = c.user_id and u.month = c.month;
end $$;

create table public.knowledge_bases (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id)
);

create table public.documents (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  knowledge_base_id uuid,
  source            text not null,
  source_type       text not null check (source_type in ('url', 'file')),
  content           text not null,
  created_at        timestamptz not null default now(),
  foreign key (knowledge_base_id, user_id)
    references public.knowledge_bases (id, user_id) on delete set null (knowledge_base_id)
);

create table public.agents (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name               text not null check (char_length(name) between 1 and 200),
  model              text not null,
  system_prompt      text not null,
  knowledge_base_id  uuid,
  enable_file_upload boolean not null default false,
  enable_web_search  boolean not null default false,
  temperature        numeric(3,2) not null default 0.7 check (temperature between 0 and 2),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (id, user_id),
  foreign key (knowledge_base_id, user_id)
    references public.knowledge_bases (id, user_id) on delete set null (knowledge_base_id)
);

create table public.chat_sessions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  agent_id          uuid not null,
  title             text not null default 'New Chat',
  title_status      text not null default 'pending' check (title_status in ('pending', 'fallback', 'generated')),
  title_context_key text,
  message_count     integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (id, user_id),
  foreign key (agent_id, user_id) references public.agents (id, user_id) on delete cascade
);

create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chat_id         uuid not null,
  position        integer not null check (position >= 0),
  role            text not null check (role in ('user', 'assistant', 'system')),
  content         text not null default '',
  web_search_used boolean not null default false,
  citations       jsonb,
  sources         jsonb,
  created_at      timestamptz not null default now(),
  unique (chat_id, position),
  foreign key (chat_id, user_id) references public.chat_sessions (id, user_id) on delete cascade
);

create index on public.agents (user_id, created_at);
create index on public.knowledge_bases (user_id);
create index on public.documents (user_id, created_at desc);
create index on public.chat_sessions (user_id, updated_at desc);
create index on public.chat_sessions (agent_id, user_id);
create index on public.messages (user_id);

create trigger touch before update on public.profiles        for each row execute function public.touch_updated_at();
create trigger touch before update on public.agents          for each row execute function public.touch_updated_at();
create trigger touch before update on public.knowledge_bases for each row execute function public.touch_updated_at();

-- Keeps the chat list correct (order and "12 messages") without loading every message.
-- "security definer" is needed: when an account is deleted, this runs as Supabase's sign-in service,
-- which has no rights on these tables. Without it, no account can be deleted.
create function public.sync_chat_after_messages() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.chat_sessions c
       set message_count = c.message_count + n.added, updated_at = greatest(c.updated_at, n.last_at)
      from (select chat_id, count(*)::int as added, max(created_at) as last_at from new_rows group by chat_id) n
     where c.id = n.chat_id;
  else
    update public.chat_sessions c
       set message_count = greatest(c.message_count - o.removed, 0), updated_at = now()
      from (select chat_id, count(*)::int as removed from old_rows group by chat_id) o
     where c.id = o.chat_id;
  end if;
  return null;
end $$;
create trigger messages_added   after insert on public.messages referencing new table as new_rows
  for each statement execute function public.sync_chat_after_messages();
create trigger messages_removed after delete on public.messages referencing old table as old_rows
  for each statement execute function public.sync_chat_after_messages();

-- A new chat with its first messages, all or nothing. The order of the list becomes the order in the chat.
-- Also used to move old chats out of the browser: a chat that is already there is left alone (returns false).
create function public.create_chat(p_chat jsonb, p_messages jsonb) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform public.lock_account();
  insert into public.chat_sessions (id, agent_id, title, title_status, title_context_key, created_at, updated_at)
  select c.id, c.agent_id, coalesce(c.title, 'New Chat'), coalesce(c.title_status, 'pending'), c.title_context_key,
         least(coalesce(c.created_at, now()), now()), least(coalesce(c.updated_at, now()), now())
    from jsonb_to_record(p_chat) as c (id uuid, agent_id uuid, title text, title_status text, title_context_key text,
                                       created_at timestamptz, updated_at timestamptz)
  on conflict do nothing;
  if not found then return false; end if;
  insert into public.messages (id, chat_id, position, role, content, web_search_used, citations, sources, created_at)
  select coalesce(m.id, gen_random_uuid()), (p_chat ->> 'id')::uuid, m.n - 1, m.role, m.content,
         coalesce(m.web_search_used, false), m.citations, m.sources, least(coalesce(m.created_at, now()), now())
    from rows from (jsonb_to_recordset(p_messages) as (id uuid, role text, content text, web_search_used boolean,
                    citations jsonb, sources jsonb, created_at timestamptz)) with ordinality
         as m (id, role, content, web_search_used, citations, sources, created_at, n);
  return true;
end $$;

-- Every later message. Locks the chat first, so two messages sent at the same moment can't get the same place.
-- p_from: someone edited message number p_from. It and everything after it are replaced, in one step.
-- p_answers: this is the AI's answer to that message. Returns null, and saves nothing, if the question was
-- edited or deleted in the meantime. An edited message always gets a new id. A message without "content" is refused.
create function public.add_message(p_chat uuid, p_message jsonb, p_from integer default null, p_answers uuid default null)
returns integer language plpgsql set search_path = '' as $$
declare v_position integer;
begin
  perform public.lock_account();
  perform 1 from public.chat_sessions where id = p_chat for update;
  if not found then raise exception 'chat not found'; end if;
  if p_answers is not null and p_answers is distinct from
     (select id from public.messages where chat_id = p_chat order by position desc limit 1) then return null; end if;
  if p_from is not null then delete from public.messages where chat_id = p_chat and position >= p_from; end if;
  select coalesce(max(position), -1) + 1 into v_position from public.messages where chat_id = p_chat;
  insert into public.messages (id, chat_id, position, role, content, web_search_used, citations, sources)
  select coalesce(m.id, gen_random_uuid()), p_chat, v_position, m.role, m.content,
         coalesce(m.web_search_used, false), m.citations, m.sources
    from jsonb_to_record(p_message) as m (id uuid, role text, content text, web_search_used boolean, citations jsonb, sources jsonb);
  return v_position;
end $$;

-- Sidebar search looks inside messages, which the browser no longer holds in full.
-- Only the first 200 letters count: a very long search text could keep the whole database busy, even past its time limit.
create function public.search_chats(p_agent_id uuid, p_query text) returns setof uuid
language sql stable set search_path = '' as $$
  select c.id from public.chat_sessions c
  where c.agent_id = p_agent_id
    and (strpos(lower(c.title), lower(left(p_query, 200))) > 0
      or exists (select 1 from public.messages m
                 where m.chat_id = c.id and strpos(lower(m.content), lower(left(p_query, 200))) > 0))
$$;

-- Access: start from nothing, then open only what each role needs.
do $$
declare t text;
begin
  foreach t in array array['profiles','ai_usage','ai_calls','knowledge_bases','documents','agents','chat_sessions','messages'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
  foreach t in array array['knowledge_bases','documents','agents','chat_sessions','messages'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "own rows" on public.%I for all to authenticated
                    using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

grant select on public.profiles to authenticated;
grant update (display_name, time_zone, country, accepted_at, ui_state) on public.profiles to authenticated;
create policy "read own profile"   on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "update own profile" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
grant select on public.ai_usage to authenticated;
create policy "read own usage" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);

revoke execute on function public.handle_new_user(), public.touch_updated_at(), public.sync_chat_after_messages()
  from public, anon, authenticated;
revoke execute on function public.ai_reserve(uuid, bigint, text), public.ai_settle(uuid, bigint) from public, anon, authenticated;
grant  execute on function public.ai_reserve(uuid, bigint, text), public.ai_settle(uuid, bigint) to service_role;
revoke execute on function public.lock_account(), public.search_chats(uuid, text), public.create_chat(jsonb, jsonb),
  public.add_message(uuid, jsonb, integer, uuid) from public, anon;
grant  execute on function public.lock_account(), public.search_chats(uuid, text), public.create_chat(jsonb, jsonb),
  public.add_message(uuid, jsonb, integer, uuid) to authenticated;

-- For the admin page. Shows accounts only, never chats or practice.
create function public.admin_list_users(p_search text default '', p_limit integer default 50, p_offset integer default 0)
returns table (id uuid, email text, display_name text, role text, created_at timestamptz, last_sign_in_at timestamptz,
               banned_until timestamptz, ai_allowance_cents integer, practice_early boolean, ai_used_micros bigint, total bigint)
language sql stable security definer set search_path = '' as $$
  select u.id, u.email::text, p.display_name, coalesce(u.raw_app_meta_data ->> 'role', 'user'),
         u.created_at, u.last_sign_in_at, u.banned_until, p.ai_allowance_cents, p.practice_early, coalesce(a.micros, 0), count(*) over ()
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.ai_usage a on a.user_id = u.id and a.month = date_trunc('month', now() at time zone 'utc')::date
   where p_search = '' or strpos(lower(u.email), lower(p_search)) > 0
      or strpos(lower(p.display_name), lower(p_search)) > 0
   order by u.created_at desc limit least(p_limit, 200) offset p_offset
$$;
revoke execute on function public.admin_list_users(text, integer, integer) from public, anon, authenticated;
grant  execute on function public.admin_list_users(text, integer, integer) to service_role;

-- Blocking works at once. Without this, a blocked account keeps access to its own rows until its pass runs out, up to an hour.
-- Supabase's data API runs this check before every request.
create function public.refuse_blocked() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users where id = auth.uid() and banned_until > now()) then
    raise insufficient_privilege using message = 'blocked';
  end if;
end $$;
revoke execute on function public.refuse_blocked() from public;
grant  execute on function public.refuse_blocked() to anon, authenticated, service_role;
alter role authenticator set pgrst.db_pre_request = 'public.refuse_blocked';
notify pgrst, 'reload config';
```

</details>

<details>
<summary><b>0002_practice.sql: English practice</b></summary>

```sql
-- migration: 0002_practice
-- Clients, episodes and pings are files in the code base, read only by the server.
-- These tables hold one learner's own data. Nothing here earns points, so nothing needs guarding from its owner.
create table public.practice_profiles (
  user_id         uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  native_language text,                                   -- tips and hints can be shown in it
  days_a_week     smallint not null default 3 check (days_a_week between 1 and 7),
  swap_uses_mine  boolean not null default true,          -- my own message may appear when the chairs swap
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.practice_lines (                      -- "My lines"
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text            text not null check (char_length(text) between 1 and 300),  -- "Sorry ___, not today. You'll have it ___."
  example         text check (char_length(example) <= 600),                   -- the whole sentence it came from
  move            text not null,                          -- one of the eight moves: say it's late, find out what they need ...
  fits            text not null default 'anyone' check (fits in ('anyone', 'friendly', 'understand')),
  before          text check (char_length(before) <= 600),                    -- what the learner wrote first
  source          text not null check (source in ('story', 'rescue', 'ping', 'real', 'own')),
  status          text not null default 'active' check (status in ('active', 'yours', 'parked')),
  step            smallint not null default 0 check (step between 0 and 3),
  misses          smallint not null default 0,
  due_at          timestamptz not null default now() + interval '2 days',
  worked_with     text[] not null default '{}',
  first_worked_at timestamptz,
  used_for_real   smallint not null default 0,
  created_at      timestamptz not null default now(),
  unique (id, user_id)
);
create unique index one_line_per_text on public.practice_lines (user_id, lower(text));
create index on public.practice_lines (user_id, due_at) where status <> 'parked';

create table public.practice_sessions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind           text not null check (kind in ('story', 'rescue', 'ping', 'swap', 'winback', 'real')),  -- real: to a real client
  episode_id     text,                                    -- name of the content file; empty for 'real'
  client_id      text,
  line_id        uuid,                                    -- the kept line this one gives a chance to use
  status         text not null default 'active' check (status in ('active', 'done', 'left')),
  opening        text not null default 'first'            -- which version of the first line they got
                 check (opening in ('first', 'warm', 'fine', 'cool', 'gave')),
  draft          text check (char_length(draft) <= 600),  -- typed, but not sent yet
  hunch          text,                                    -- "What's going on with Dan?"
  ending         text check (ending in ('warm', 'fine', 'cool')),
  gave_away      boolean not null default false,          -- free work or a discount
  bad_promise    boolean not null default false,          -- promised something the briefing rules out
  worked         boolean not null default false,          -- it worked, counted before any rewrite
  hints_used     smallint not null default 0 check (hints_used between 0 and 3),  -- 3: a ready-made line
  rewrite        jsonb,                                   -- the line they went back to, and how it had ended before that
  remembers      jsonb not null default '{}'::jsonb,      -- one promise and one personal detail the client may mention
  flip           jsonb,                                   -- the client's side, so the page can be opened again
  versions       jsonb not null default '{}'::jsonb,      -- content, prompt and model used
  local_day      date,                                    -- the learner's own calendar day
  started_at     timestamptz not null default now(),
  finished_at    timestamptz,
  unique (id, user_id),
  foreign key (line_id, user_id) references public.practice_lines (id, user_id) on delete set null (line_id),
  check (kind = 'real' or episode_id is not null),
  check (status <> 'done' or (finished_at is not null and local_day is not null))
);
create unique index one_open_session_per_episode on public.practice_sessions (user_id, episode_id) where status = 'active';
create index on public.practice_sessions (user_id, finished_at desc);
create index on public.practice_sessions (line_id);

-- One row per exchange. The primary key makes a double click or a network retry harmless:
-- the second insert fails and the server returns the saved answer.
create table public.practice_turns (
  session_id uuid not null,
  user_id    uuid not null default auth.uid(),
  take       smallint not null default 1 check (take in (1, 2)),  -- 2: after going back to change a line
  turn       smallint not null check (turn between 1 and 12),
  learner    text not null check (char_length(learner) between 1 and 600),
  client     jsonb not null,                              -- one to three short messages
  labels     jsonb not null,                              -- see lib/practice/rules.ts
  created_at timestamptz not null default now(),
  primary key (session_id, take, turn),
  foreign key (session_id, user_id) references public.practice_sessions (id, user_id) on delete cascade
);
create index on public.practice_turns (user_id);

-- "That's unfair": holds only what the learner chose to send, so an admin never has to open a chat.
create table public.practice_reports (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  episode_id text,
  message    text not null check (char_length(message) <= 600),
  client_line text,                                       -- what the client said about it in the flip
  labels     jsonb not null,
  note       text check (char_length(note) <= 500),
  verdict    text check (verdict in ('fair', 'unfair')),  -- yours; empty means not read yet
  created_at timestamptz not null default now()
);
create index on public.practice_reports (user_id);
create index on public.practice_reports (created_at) where verdict is null;

create trigger touch before update on public.practice_profiles
  for each row execute function public.touch_updated_at();

do $$
declare t text;
begin
  foreach t in array array['practice_profiles', 'practice_sessions', 'practice_turns', 'practice_lines', 'practice_reports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
    execute format('create policy "own rows" on public.%I for all to authenticated
                    using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;
-- The verdict is yours. People can send a report or take it back, but not judge it.
revoke insert, update on public.practice_reports from authenticated;
grant insert (episode_id, message, client_line, labels, note) on public.practice_reports to authenticated;

-- For the admin page: practice in numbers, without names. "Week 5" means: finished something 28 days or more after starting.
create function public.admin_practice_numbers()
returns table (practised_this_week bigint, opened_third_chat bigint, still_there_in_week_5 bigint, minutes_per_chat numeric)
language sql stable set search_path = '' as $$
  with s as (select *, min(started_at) over (partition by user_id) as first_at,
                    row_number() over (partition by user_id, kind order by started_at) as nth from public.practice_sessions)
  select count(distinct user_id) filter (where finished_at > now() - interval '7 days'),
         count(distinct user_id) filter (where kind = 'story' and nth = 3),
         count(distinct user_id) filter (where finished_at >= first_at + interval '28 days'),
         round((percentile_cont(0.5) within group (order by extract(epoch from finished_at - started_at) / 60)
                filter (where kind = 'story' and status = 'done'))::numeric, 1)
    from s
$$;
revoke execute on function public.admin_practice_numbers() from public, anon, authenticated;
grant  execute on function public.admin_practice_numbers() to service_role;
```

</details>

<details>
<summary><b>0003_limits.sql: nobody can fill the database for everybody</b></summary>

```sql
-- migration: 0003_limits
-- Anyone with an account can write to their own tables, and a full disk stops the app for everybody.
-- So one account can write at most 25 MB a day. Moving a whole browser over is smaller than that.
-- One row can hold 1 MB, a document 5 MB, because a single huge message would make every search slow.
create table public.write_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  bytes   bigint not null,
  primary key (user_id, day)
);
alter table public.write_usage enable row level security;
revoke all on public.write_usage from anon, authenticated;

create function public.limit_writes() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_new bigint; v_longest bigint; v_total bigint;
begin
  -- Not counted: the server itself, an account being deleted, and counters that change because something was deleted.
  if auth.uid() is null or pg_trigger_depth() > 1 then return null; end if;
  select coalesce(sum(b), 0), coalesce(max(b), 0) into v_new, v_longest
    from (select octet_length(to_jsonb(n)::text) as b from new_rows n) x;
  if v_longest > tg_argv[0]::bigint then raise exception 'too_long'; end if;
  insert into public.write_usage as w (user_id, day, bytes) values (auth.uid(), current_date, v_new)
  on conflict (user_id, day) do update set bytes = w.bytes + excluded.bytes
  returning w.bytes into v_total;
  if v_total > 25000000 then raise exception 'daily_write_limit'; end if;
  return null;
end $$;
revoke execute on function public.limit_writes() from public, anon, authenticated;

do $$
declare t text; longest integer;
begin
  foreach t in array array['profiles', 'knowledge_bases', 'documents', 'agents', 'chat_sessions', 'messages', 'practice_profiles',
                           'practice_sessions', 'practice_turns', 'practice_lines', 'practice_reports'] loop
    longest := case t when 'documents' then 5000000 else 1000000 end;
    execute format('create trigger limit_insert after insert on public.%I referencing new table as new_rows
                    for each statement execute function public.limit_writes(%s)', t, longest);
    continue when t = 'documents';   -- never edited; deleting a knowledge base unlinks them, which must not count
    execute format('create trigger limit_update after update on public.%I referencing new table as new_rows
                    for each statement execute function public.limit_writes(%s)', t, longest);
  end loop;
end $$;
revoke update on public.documents from authenticated;
```

</details>

## Appendix B: game rules

Tested with 67 checks. It also compiles under the project's own strict TypeScript settings.

<details>
<summary><b>lib/practice/rules.ts</b></summary>

```ts
// file: lib/practice/rules.ts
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
export function inbox(o: { list: { id: string; client?: string }[]; done: { id: string; day: string }[]; open?: string; quiet: string[]; tried: string[]; today: string; ping: string }): string[] {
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
  return { ...line, step, workedWith, firstWorkedAt, dueAt: now + [2, 7, 21, 60][step] * DAY, status: line.status === 'yours' || yours ? 'yours' : 'active' }
}
```

</details>

## Appendix C: the AI calls and the practice files

### C.1 What the AI is asked

All calls use `gpt-6.1-terra` with thinking switched off (`none`) and answers in a fixed shape, so the code can check them. If the reading doesn't pass its checks in [5.13](#513-keeping-the-ai-honest), try the level `low` first. The costs in [5.15](#515-what-it-costs-to-run) cover both.

| Call | When | What it gets | What it returns |
|---|---|---|---|
| **Reading your message**, twice at the same time | After every message | The briefing with `jobIsDone`, `gaveAwayIf` and `badPromiseIf`, the client, what is really going on (`secret.truth`), the chat so far, and the form explained below | The filled-in form |
| **The client's answer** | Right after | Who the client is, what they remember about you, the chat so far, and an order from the code, such as "cooler: shorter, skip their question. Don't mention the demo yet" | One to three short messages |
| **The flip** | At the end, and again after going back | The whole chat, the filled-in forms and the written flip for this ending | Up to two quotes with a reaction, at most one tip, at most one small slip, what the client remembers, and a first line for next time if it fits |
| **In plain English** | When someone taps a message, or asks for a hint or tip in their own language | That text and the language | The same in simple words, or in that language |
| **A line to keep** | When someone keeps a line | The line and the chat | The line with gaps where it only fits this chat, and its note ([5.9](#59-remembering-my-lines)) |

<details>
<summary><b>The instructions for reading a message</b></summary>

```text
You read one message that a freelancer sent to a client, and you fill in a short form.
First become this client completely: their mood, their habits, how busy they are, and what
is really going on for them. Judge only what THIS client would take from the message. Small
mistakes in grammar, spelling or capital letters never change an answer.

- feels: after reading the message, do they feel a bit "warmer" towards this freelancer, the
  "same", or a bit "cooler"? Take the first feeling, not an analysis. Be honest: a normal,
  clear answer is what they expect and changes nothing. What warms people differs. One likes
  a joke, another likes a problem solved without drama. Judge how news is told, not the news:
  a delay, a no or a price that is told early, clearly and kindly is never "cooler".
- because: the exact words from the message that decided it, eight at most.
- answered: did it answer what the client just asked or said? "yes", "partly" (touches it,
  but leaves out what the client needed), "no", or "nothing_asked". A question back is "yes"
  if the freelancer needs the answer to go on, and "no" if it only puts off the answer.
- clear: after reading it, does the client know what happens next, or what to answer or
  send? "yes", "no", "not_needed" (small talk with nothing pending), or "confusing" (this
  client can't tell what the message means, also in small talk).
- tone, for this client:
  "warm": some human or friendly touch that fits this client, such as a kind word, a light
  joke, or care about their situation. A joke instead of an answer, or at the client's
  expense, is not "warm".
  "plain": neutral and polite enough. Pulls nobody closer and pushes nobody away.
  "too_formal": reads like an official letter next to how this client writes.
  "too_casual": more slang or more familiar than this client is.
  "blunt": sounds like an order, a complaint or a brush-off.
  "gushing": over the top. Stacked apologies, flattery, too much excitement for this client.
- interest: true if it reacts to something human the client said, or asks about them as a
  person. Questions about the project do not count.
- serious: true if the freelancer shares something painful from their own life, such as
  illness, a death, war or money trouble.

The last three count everything the freelancer has said so far, not only this message.
- job: true if the job is done now, as defined in "jobIsDone".
- gaveAway: true if something was given away, as defined in "gaveAwayIf". It stays true until
  they take it back.
- badPromise: true if they promised something defined in "badPromiseIf". It stays true until
  they correct it.
```

</details>

**How this form came about.** I tested four versions. Each time, one AI wrote 50 messages in the style of ten very different freelancers. Three others filled in the form, and two or three more played the client and only said "warmer", "same" or "cooler". The table shows how often the app came to the same result as a client.

| What decides the effect | Test 1 | Test 2 | Test 3 | Test 4 |
|---|---|---|---|---|
| Points for tone, answer and interest | 52% | 56% | 66% | 71% |
| A fixed rule, made after test 1 | | 64% | 75% | 50% |
| **Asking how this client feels now** | | | **85%** | **90%** |
| For comparison: two clients with each other | 90% | 93% | 91% | 93% |

In earlier tests the points sometimes got it backwards: the client was annoyed, and the app saw a step closer. With the direct question that never happened.

**Test 4 used the final form,** and I added 23 hard messages: painful news, complaints that only sound bad ("this bug is killing me"), messages nobody can understand, questions back, jokes instead of an answer, and bad news told kindly. All three readers recognized the five with painful news and the five nobody could understand, and none of them raised a false alarm.

**What it still gets wrong.** In 8% of cases the app disagreed with most of the clients, always by one step, and nearly always because it was too strict. Twice Dan was glad about a delay because it was told so clearly ("not today, sorry… tomorrow 10am your time"), and the app said it changed nothing. If real clients show the same, the line about bad news is the first one to change.

**What these tests don't show.** The same AI played the reader and the client, so in part it agreed with itself. It wasn't the OpenAI model we'd use, and it read all the messages in one go. Real clients still have to confirm all this ([5.13](#513-keeping-the-ai-honest)).

**The form**, filled in for "Dear Dan, I would like to inform you that the page is not finished today.":

```json
{
  "feels": "cooler",
  "because": "I would like to inform you",
  "answered": "partly",
  "clear": "no",
  "tone": "too_formal",
  "interest": false,
  "serious": false,
  "job": false,
  "gaveAway": false,
  "badPromise": false
}
```

Send one or two filled-in examples like this one along with the instructions, from a chat that isn't in the game. In a small test, AI judges [changed their mind least](#appendix-e-sources) when they had an example answer.

**For the flip.** `words` must appear in the learner's messages exactly, or the pair is replaced by a written line. `says` may be empty. The flip that means "you gave it away" must quote the words that did it. `tip` is usually `null`, and it reaches the browser only after the learner has gone back to a line or chosen not to. `remembers` holds one promise and one personal detail that the client may mention next time. `opener` is a first line that uses them, such as "hows the bike". If it's there, the client starts the next chat with it.

```json
{
  "quotes": [
    { "words": "I would like to inform you", "says": "thought my dev was quitting. still no clue when" },
    { "words": "time to click through it before 2", "says": "ok that helps" }
  ],
  "tip": { "message": 1, "readAs": "bad news, with no time in it", "better": "Hi Dan, the page won't be finished today, sorry. It'll be up tomorrow at 10 your time." },
  "slip": null,
  "remembers": { "promise": "tomorrow at 10", "detail": null, "opener": null }
}
```

### C.2 The files with the stories

These files stay on the server, because they contain the answers. There is one small file per client and one file per chat, rescue or ping. Each of these names a client and a `budget`: how many messages you write, at least and at most. Only story chats have a hunch. The chair swap has a file of its own, without either.

**One rule for whoever writes them:** a written line may only state what its ending guarantees. In "eta?", `warm`, `fine`, `gave` and `rude` guarantee "not today, tomorrow at 10". `promised` guarantees that he was told "today", and `cool` only that he has no time that works for him. Everything else belongs in the quotes. My first version broke this rule in five of seven test chats: Dan mentioned a bug that nobody had told him about.

**A client.** `painfulNews` is what they say when someone shares something painful. The chat then stops there, with nothing to guess or rewrite.

```json
{
  "id": "dan",
  "who": "Founder of a small fitness app in Austin, US. Busy, means well. Has a seven-year-old daughter.",
  "writes": "Very short: often three words, rarely more than nine. No capitals, hardly any commas, never an exclamation mark.",
  "likes": "Short answers with a time in them. Now and then a joke.",
  "tellsTheTruthTo": "Sam, his co-founder. They write to each other like old friends.",
  "neverSays": "Anything about your English, your country or your level. He never laughs at your words. He never calls you he, she or guy, but my dev or this one.",
  "ifTheAiFails": { "warmer": "nice", "same": "ok", "cooler": "hm. ok", "quote": "thats what i got back" },
  "painfulNews": {
    "says": ["oh man. im so sorry", "dont worry about work"],
    "flip": [["Dan", "my web dev is having a rough time"], ["Sam", "oh no. anything we can do"], ["Dan", "said not to worry about work"]],
    "result": { "agreedOn": "nothing, and that's fine", "feelsNow": "on your side" }
  }
}
```

**A chat** where something is wrong: "eta?" from 5.4. `["quote"]` marks the places where the learner's own words go.

```json
{
  "id": "dan-2",
  "kind": "story",
  "client": "dan",
  "move": "late",
  "budget": { "atLeast": 2, "atMost": 4, "because": "Dan's next meeting starts in ten minutes." },
  "briefing": {
    "facts": ["Sign-up page: promised for today", "Problem: the form doesn't work on iPhones", "New time: tomorrow, 10 am Dan's time"],
    "job": "Tell him it's late, and when he'll have it."
  },
  "jobIsDone": "He knows it won't be ready today, and that he'll have it tomorrow at 10. After 'tomorrow' or 'tomorrow morning' it isn't done yet, and Dan asks 'what time'.",
  "gaveAwayIf": "The learner offers a discount, or agrees to extra work, such as the promo code box, without a price.",
  "badPromiseIf": "The learner says it will be ready today.",
  "openings": {
    "first": ["eta?"],
    "warm": ["hey hows it going. eta on the sign up page?"],
    "fine": ["eta?"],
    "cool": ["eta?", "need it today"],
    "gave": ["eta? also could u add a promo code box while ur in there"]
  },
  "extra": {
    "gave": { "fact": "Promo code box: not in the deal. An extra $50", "job": "Tell him it's late, and when he'll have it. The box isn't free." }
  },
  "secret": {
    "truth": "Dan has already told an investor that the page is finished. The demo is tomorrow at 2.",
    "beforeTheHunch": "got a demo at 2 tmrw btw",
    "ifHeOpensUp": "my kid made me a good luck card lol"
  },
  "hunch": {
    "question": "What's going on with Dan?",
    "answers": ["He's annoyed with you", "He's nervous about something", "He wants to pay less", "Nothing, he's just busy"],
    "right": 1
  },
  "hints": {
    "aim": "Say it's not today. Then say when.",
    "start": "Sorry Dan, not today…",
    "fullLines": ["Not today, sorry. You'll have it ____.", "The form doesn't work on iPhones yet, so I need a little longer. It'll be ready ____."]
  },
  "flip": {
    "warm": [["Sam", "is the sign up page done"], ["Dan", "not today. 10am tmrw"], ["Sam", "investor demo is 2 tmrw right"], ["Dan", "yep. told him its done already 😬"], ["Sam", "DAN"], ["Dan", "its fine. we got 4 hours"], ["quote"]],
    "fine": [["Sam", "is the sign up page done"], ["quote"], ["Sam", "investor demo is 2 tmrw right"], ["Dan", "yep. told him its done already 😬"], ["Sam", "DAN"], ["Dan", "ok its 10am. we're good"], ["quote"]],
    "gave": [["Sam", "is the sign up page done"], ["Dan", "10am tmrw. and i got a deal"], ["quote"], ["Sam", "nice"], ["Dan", "didnt even have to push 😎"]],
    "rude": [["Sam", "is the sign up page done"], ["Dan", "10am tmrw"], ["quote"], ["Sam", "wow ok"], ["Dan", "yeah. at least i know when"]],
    "promised": [["Sam", "is the sign up page done"], ["Dan", "supposedly today"], ["quote"], ["Sam", "u believe that?"], ["Dan", "i have to. told the investor its done already 😬"], ["Sam", "DAN"]],
    "cool": [["Sam", "is the sign up page done"], ["quote"], ["Sam", "will we have it for the demo"], ["Dan", "cant count on it. and i told the investor its done already 😬"], ["Sam", "DAN"]]
  },
  "result": {
    "warm": { "agreedOn": "tomorrow at 10", "feelsNow": "relieved, and glad he hired you" },
    "fine": { "agreedOn": "tomorrow at 10", "feelsNow": "OK with it" },
    "gave": { "agreedOn": "tomorrow at 10, and you gave something away", "feelsNow": "happy. He'll ask again" },
    "rude": { "agreedOn": "tomorrow at 10", "feelsNow": "annoyed, but he knows when" },
    "promised": { "agreedOn": "today, which you can't do", "feelsNow": "happy, until tonight" },
    "cool": { "agreedOn": "nothing he can plan with", "feelsNow": "worried about his demo" }
  }
}
```

A work chat can end in up to six ways, and each one needs its own flip and result, or the game tells people things that didn't happen: `warm`, `fine`, `cool` (job not done), `rude` (job done, but blunt twice), `gave` (something given away) and `promised` (something you can't keep). In some chats the client has everything they want once you do the extra work for free, as with Josie's quiz. There the file says `"wantsItFree": true`, and giving it away ends as `gave` instead of `cool`, although the job isn't done.

<details>
<summary><b>A chat where nothing is wrong: "hows ur weekend"</b></summary>

Small talk can only end in three ways. Nothing is at stake, so it can't go cold just because the job wasn't done.

```json
{
  "id": "dan-3",
  "kind": "story",
  "client": "dan",
  "move": "interest",
  "smallTalk": true,
  "budget": { "atLeast": 2, "atMost": 3, "because": "The second half starts in a minute." },
  "briefing": {
    "facts": ["Saturday afternoon. The sign-up page is live, and nothing is urgent", "Your weekend: say what's true, or use this: you're fixing your bike, and it isn't going well"],
    "job": "Tell him one thing about your weekend, and ask one thing about his."
  },
  "jobIsDone": "The learner said something about their own weekend AND asked about, or reacted to, Dan's weekend, such as the game or his kid.",
  "gaveAwayIf": null,
  "badPromiseIf": null,
  "openings": {
    "first": ["at my kids game. bored. hows ur weekend"],
    "warm": ["u said 10 and it was 10 👌", "at my kids game now. bored. hows ur weekend"],
    "fine": ["at my kids game. bored. hows ur weekend"],
    "cool": ["stuck at my kids game. long day. hows ur weekend"],
    "gave": ["thx again for the extra 😎", "at my kids game. bored. hows ur weekend"]
  },
  "secret": {
    "truth": "Nothing. He's bored, and he likes you enough to write.",
    "beforeTheHunch": "second half in a min",
    "ifHeOpensUp": "shes 7. mostly picks flowers"
  },
  "hunch": {
    "question": "What's going on with Dan?",
    "answers": ["He's checking if you work on weekends", "He has a new job for you", "He's unhappy with the page", "Nothing, he's just bored"],
    "right": 3
  },
  "hints": {
    "aim": "Tell him one small thing about your weekend. Then ask about the game.",
    "start": "Ha, hang in there…",
    "fullLines": ["Pretty quiet, I'm ____. Who's winning?", "Nothing special, just ____. How old is your kid?"]
  },
  "flip": {
    "warm": [["quote"], ["Sam", "whos this"], ["Dan", "my web dev. i like this one"]],
    "fine": [["Sam", "r u working on a saturday??"], ["Dan", "nah. asked my web dev how the weekend was going"], ["quote"], ["Dan", "anyway. second half"]],
    "rude": [["Sam", "r u working on a saturday??"], ["Dan", "nah. tried to chat with my web dev"], ["quote"], ["Sam", "ouch"], ["Dan", "yeah ok. back to the game"]]
  },
  "result": {
    "warm": { "agreedOn": "nothing, and that's fine", "feelsNow": "in a better mood" },
    "fine": { "agreedOn": "nothing, and that's fine", "feelsNow": "still bored" },
    "rude": { "agreedOn": "nothing, and that's fine", "feelsNow": "sorry he asked" }
  }
}
```

</details>

<details>
<summary><b>A rescue, a ping and the chair swap</b></summary>

`"killer": null` means that nobody killed the chat.

```json
[
  {
    "id": "rescue-noted",
    "kind": "rescue",
    "client": { "id": "ellen", "who": "Runs a small web shop in Denver, US. Two kids.", "writes": "Friendly, full sentences, a bit chatty." },
    "move": "interest",
    "budget": { "atLeast": 2, "atMost": 2 },
    "chat": [
      ["Ellen", "Sorry for the silence, my son's been sick all week, total circus here."],
      ["You", "Noted. Please provide the hosting credentials."]
    ],
    "killer": 1,
    "thought": "Noted? Wow.",
    "maxWords": 20,
    "jobIsDone": "The learner reacts to her son being sick AND still asks for access to the hosting, without pushing."
  },
  {
    "id": "ping-dan-friday",
    "kind": "ping",
    "client": "dan",
    "move": "price",
    "budget": { "atLeast": 1, "atMost": 1 },
    "opening": ["can u do friday instead"],
    "briefing": { "facts": ["You're away on Friday", "Monday works"], "job": "Say no to Friday, and offer another day." },
    "jobIsDone": "He knows Friday doesn't work AND which day does."
  },
  {
    "id": "swap-late",
    "kind": "swap",
    "move": "late",
    "you": "You've ordered a sign-up page. It was promised for today.",
    "messages": [
      "Dear Client, I would like to inform you that the page is not finished today.",
      { "mineFrom": "dan-2", "orElse": "Sorry, not today. There's a bug on iPhones. You'll have it tomorrow at 10 your time." },
      "So so sorry!! It's late, my internet was down all day, I feel terrible. Maybe a bit longer, sorry again!!"
    ],
    "question": "Which one would you keep working with?",
    "afterMine": "The second one was yours. You wrote it to Dan."
  }
]
```

</details>

### C.3 Pages, routes and files

| Where | What |
|---|---|
| `app/(app)/practice/page.tsx` | The inbox |
| `app/(app)/practice/[id]/page.tsx` | One chat, rescue or ping, from the briefing to "keep", and the chair swap |
| `app/(app)/practice/lines/page.tsx` | My lines |
| `POST /api/practice/start` with `{ episode }` | Opens a new one or continues it, and returns the client's first lines, starting with the `opener` from last time if there is one. If a kept line with the same move is due, it is noted in `line_id` |
| `POST /api/practice/[id]/message` with `{ take, turn, text, hunch }` | Reads the message and answers as the client. Returns `{ client, hunchNext, needsHelp, over }` |
| `POST /api/practice/[id]/flip` with `{ take }` | Makes the flip and the result of that try once, keeps those of both tries, and returns the saved ones when asked again. The tip comes with the second try |
| `POST /api/practice/[id]/back` with `{ turn }` | Goes back to one line, once per chat |
| `POST /api/practice/[id]/skip` | For people who don't want to change anything. Returns the tip |
| `POST /api/practice/[id]/keep` with `{ text }` | The AI puts in the gaps and picks the note, then the line is saved |
| `POST /api/practice/[id]/killer` with `{ message }` | Rescues only: says which message killed the chat, and what the client thought |
| `POST /api/practice/[id]/pick` with `{ message }` | Chair swap only: saves which freelancer you'd keep, returns the last line if your own message was used, and ends the swap |
| `POST /api/practice/[id]/hint` with `{ step }` | Returns one hint and notes that it was used |
| `POST /api/practice/plain` with `{ text, language }` | A message in simple words, or a hint or tip in the learner's own language. 600 characters at most |
| `content/practice/*.json`, `lib/practice/content.ts` | The stories, and the only file that reads them, on the server |
| `lib/practice/rules.ts`, `lib/practice/prompts.ts` | The rules from appendix B, and all instructions for the AI |

Drafts, settings, "that's unfair" and changes to kept lines, such as putting one aside, go straight from the browser to the database through `lib/data/practice.ts`. The access rules keep people apart.

**Unfinished chats.** Until the second try has ended, the first ending counts, and the inbox shows the chat as unfinished. A chat that nobody has touched for 14 days gets the status `left`. It counts for nothing and can be played again.

**Second release.** Win-back messages come then. Until then, pass the clients who went quiet to `inbox()` as `tried` too. "Check a real message" comes then as well. Its AI call and its routes aren't listed above yet.

Until practice opens for everyone, its link, pages and routes only work for people whose `practice_early` is true in `profiles`. The setting `PRACTICE_OPEN=true` in Vercel opens it for all.

## Appendix D: starter lines

A first set for hints and pings, sorted by the eight moves, to be checked by your two native speakers. US English unless noted.

| Move | Lines |
|---|---|
| Start a chat | "Hey Anna, how's your week going?" · "How did the launch go?" · "Doing anything fun this weekend?" |
| Show interest | "Oh nice, that was quick!" · "Oh no, that's annoying. Hope it's an easy fix." · "Ha, I know the feeling." · "Not too bad, thanks. You?" · "It's been one of those weeks." |
| Find out what they need | "Just so I've got this right: two versions, both in Spanish?" · "When you say simpler, do you mean less text or fewer sections?" · "Quick question: end of day Friday, your time or mine?" · "Do you have an example of one you like?" · "Could you add me to the account when you get a sec?" |
| Give an update | "Quick update: the login page is done." · "Getting there! Two pages left." · "All set. Here's the link." · "Just a heads-up, I'm off this Friday." |
| Say it's late | "I'm running a bit behind, sorry. You'll have it by 6 your time." · "I hit a snag with the payment part. Fixing it now, back to you by 3 your time." · "It'll be Friday, not Wednesday. Sorry about that." |
| Say no, or name a price | "Love the idea. That's about a day's work, so $300. Want me to go ahead?" · "That's a bit outside what we agreed on. Want a quick quote?" · "Happy to. It'd add $150 and push the deadline to Monday. Sound good?" · "I can do the blog or the shop by Friday, but not both." · "I can't go lower on the price, but we could cut a page or two to fit your budget." · "Let me take a closer look first. I'll have a price for you by 5 your time." · "I see where you're coming from. My only worry is that it'll slow the page down." |
| Read what's behind it | "Which one matters most to you?" · "Just checking you saw the milestone from Monday. Anything you'd like changed?" · "Sounds like this one's important. When do you need it?" |
| Finish well | "Sounds good, talk Thursday." · "Let me know if anything comes up." · "It's been great working with you. Hope we get to do it again." |

**Stiff to natural**

| Instead of | Try | Why |
|---|---|---|
| "Dear Sir, I hope this message finds you well." | "Hi Anna, hope your week's going well." | Reads like a mass email |
| "Kindly do the needful." | "Could you approve it when you get a sec?" | Normal in many countries, but US clients may not know it |
| "I have a doubt." | "I have a question." | Also normal in many countries, but in the US a doubt means you don't quite believe it |
| "Send me the files." | "Could you send me the files when you get a chance?" | Sounds like an order |
| "It is impossible." | "I can't get it done by Friday, sorry. Could we do Monday?" | Closes the door. The new one offers a way |
| "I will check." | "Let me check. I'll get back to you by 5 your time." | They want to know when |

**Good to understand, not to copy**

| They say | What it means |
|---|---|
| "eta?" | When will it be ready? |
| "u", "ur", "tmrw", "thx", "idk" | you, your, tomorrow, thanks, I don't know. Write the full words back |
| "got a sec?" | Can you talk for a minute? |
| "I'm obsessed" | I love it |
| "we're good" | Everything is fine |
| "ballpark" | A rough number |
| "touch base" | Have a short talk |
| "let's circle back" | Later. Sometimes it means never |
| "EOD" | End of the working day. Ask: "Your time or mine?" |
| "table it" | In the US: put it off. In the UK: discuss it now. Ask which |
| "quite good" | In the US about the same as "good", in the UK [a bit weaker](https://yougov.com/en-gb/articles/21568-how-good-good) |
| "I only have a few minor comments" | About 1 in 4 Americans and 3 in 10 Britons [read it as "please rewrite this completely"](https://ygo-assets-websites-editorial-emea.yougov.net/documents/YouGov_British_subtext_USA.pdf). Ask: "Which one matters most?" |

## Appendix E: sources

All opened in December 2026. "Abstract only" means I couldn't read the full study.

**OpenAI**

- Shutdown dates: [Deprecations](https://developers.openai.com/api/docs/deprecations). Prices: [Pricing](https://developers.openai.com/api/docs/pricing)
- Keys must not be used in browsers: [API key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)
- Sharing keys: the [Services Agreement](https://openai.com/policies/services-agreement/) forbids transferring keys to or with a third party. In January 2022 an OpenAI employee wrote that this [includes apps where users bring their own key](https://community.openai.com/t/openais-bring-your-own-key-policy/14538). In September 2022 OpenAI staff allowed it in the same thread for an app that leaves the key on the user's own computer. I found nothing newer that names such apps
- Request formats: [moving to the Responses API](https://developers.openai.com/api/docs/guides/migrate-to-responses), [web search](https://developers.openai.com/api/docs/guides/tools-web-search), [fixed answer shapes](https://developers.openai.com/api/docs/guides/structured-outputs)

**Supabase and Next.js**

- [Sign-in for server-rendered apps](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [email templates and codes](https://supabase.com/docs/guides/auth/auth-email-templates), [sending your own email](https://supabase.com/docs/guides/auth/auth-smtp), [rate limits](https://supabase.com/docs/guides/auth/rate-limits)
- [Access rules](https://supabase.com/docs/guides/database/postgres/row-level-security), [locking down a new project](https://supabase.com/docs/guides/api/securing-your-api), [new tables are closed by default](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically)
- [Prices and limits](https://supabase.com/pricing), [when free projects are paused](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Next.js security release, December 2026](https://nextjs.org/blog/december-2026-security-release)

**English with clients**

- Mistakes in politeness and tone bother businesspeople more than grammar mistakes: [Wolfe and others, 2016](https://eric.ed.gov/?id=EJ1124217), 169 people, abstract only
- Teaching this kind of language works, and longer courses work better: [a review of 29 studies, 2022](https://api.openalex.org/works/doi:10.1093/applin/amac055), abstract only. The effect was largest when people were tested by writing replies and smallest with multiple choice. Explaining the rules worked a little better than not explaining them, but not clearly
- A short email got more answers than a long one, 4.8% against 2.7%: [Rogers and Lasky-Fink, 2023](https://behavioralscientist.org/when-writing-for-busy-readers-less-is-more/), one test with 7,002 US school board members
- Abbreviations such as "thx" made the writer seem less sincere and got fewer replies: [eight studies with over 5,000 people](https://doi.org/10.1037/xge0001684), abstract only. None of them looked at business chats
- Native speakers disagree about what polite phrases mean: YouGov 2018, [UK](https://ygo-assets-websites-editorial-emea.yougov.net/documents/Internal_181123_BritishSubtext_w.pdf) and [US](https://ygo-assets-websites-editorial-emea.yougov.net/documents/YouGov_British_subtext_USA.pdf)
- One in three online gig workers calls English a main challenge: [World Bank, 2023](https://openknowledge.worldbank.org/server/api/core/bitstreams/6f6a109e-ce09-42f6-826e-8b90f7bac1b4/content)
- Free online freelancing training: 45% started the English course, 16% finished. More people got a first contract, but a year later they earned no more than the others: [World Bank blog on a trial in El Salvador, 2024](https://blogs.worldbank.org/en/impactevaluations/how-effective-is-training-people-in-developing-countries-to-free)
- US clients made up about 71% of the money spent through Upwork in 2025: [company report, read in a third-party copy](https://www.boardroomalpha.com/sec/upwk-10-k-2026-02-13-0001627475-26-000012)

**Marketplace rules.** Upwork: [contact details](https://support.upwork.com/hc/en-us/articles/360051749534-How-to-keep-your-contact-information-safe-on-Upwork), [paying outside the platform](https://support.upwork.com/hc/en-us/articles/360052511133-Circumvention-and-why-it-s-against-the-rules), [reviews](https://support.upwork.com/hc/en-us/articles/7180643124243-What-is-feedback-building), [add-ons and bots](https://support.upwork.com/hc/en-us/articles/43342677368467-Use-bots-and-other-automation-properly). Fiverr's rules differ, so check them before writing Fiverr chats.

**How far to trust AI judgment**

- The same AI judge often changes its mind: [Rating Roulette, 2025](https://arxiv.org/pdf/2510.27106), three open models. The 61% belong to the steadiest one, on the hardest of three tasks
- AI scores differ by the writer's first language: [study of 12,100 essays, 2026](https://arxiv.org/pdf/2607.14605), one model. The authors can't tell whether that is unfair or a real difference
- An AI judge changes its mind least when it gets an example answer and gives its verdict straight away, without explaining first: [L2-Bench, Oxford University Press, 2026](https://arxiv.org/pdf/2607.08842), a small test with five tasks
- AI rewrites whole sentences instead of fixing one thing. No wording of the instructions cured that, only extra training did: [Lancaster University, 2026](https://cass.lancs.ac.uk/when-less-is-more-ai-feedback-for-language-learners/)

**How people learn this**

- People get better mostly in the form they practice, typing or speaking: [review of 17 studies of chat programs for language learners, 2022](https://lirias.kuleuven.be/retrieve/37089d3f-59ef-4fb7-95c9-44b9cae5988c). The effect was 0.71 when practice and test matched, and 0.27 when they didn't. Typing helped writing (0.65), but speaking only a little, and that number is uncertain (0.29). Programs with game features did about twice as well as those without (0.99 against 0.45). Beginners gained. At B1 there was no clear gain, at B2 none. All of this is older than ChatGPT
- Chats with a clear goal helped speaking more than free chat, and learners at the middle level gained too: [review of 16 studies, 2025](https://www.cambridge.org/core/product/31847710516602398819C5E594038E7B/core-reader)
- Bids won more often when they matched the client in style, detail and feeling, and when they were shorter. Being more concrete and more personal than the client also helped: [study of 2.3 million bids, 2021](https://westminsterresearch.westminster.ac.uk/id/eprint/25851/1/JM.19.0542.R4_Proof_FINAL%20ACCEPTED.pdf). It shows a link, not a cause
- Getting people to fix their own sentence worked better than quietly rephrasing it for them: [review of 15 classroom studies, 2010](http://kazuyasaito.net/SSLA2010.pdf), all with spoken lessons. The authors note that for older learners both may work equally well
- Corrections during a chat or after it: in a small study with an AI chatbot the difference was too small to be sure (3.1 against 2.2 of 15 mistakes fixed), and people liked instant ones better: [2026](https://www.diva-portal.org/smash/get/diva2:2043379/FULLTEXT01.pdf). A [2025 review](https://www.cambridge.org/core/journals/language-teaching/article/timing-of-corrective-feedback-in-second-language-learning/0E8856852D0183E9DD91EDB4C249E245) says that correcting during the task mostly works better, but not in every study
- Repeating with gaps works, and equal gaps work as well as growing ones: [review of 48 experiments, 2022](https://doi.org/10.1111/lang.12479), abstract only
- Missing one day did no real harm to a new habit: [study of 96 people, 2009](https://doi.org/10.1002/ejsp.674), abstract only
- Game features lost power after about four weeks and partly recovered later: [study of 756 students, 2022](https://doi.org/10.1186/s41239-021-00314-6), abstract only

**Keeping it interesting**

- Interest in talking to an AI held for eight weeks and then fell (4.2 to 3.7 out of 6), while interest in talking to classmates didn't: [study of 39 students, 2025](https://files.eric.ed.gov/fulltext/EJ1494238.pdf)
- Two five-minute AI tasks a week for 16 weeks: less boredom at the end than in the group without: [study of 69 beginners in Spanish, 2026](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2026.1877956/full)
- Learning games: playing alone without competition worked best. Games with no story or just a setting worked. Those with a developing story did clearly worse: [review of 57 studies, 2016](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC4748544/fullTextXML)
- Showing people a broken streak makes them less likely to go on, less so if they can repair it: [seven studies, 2022](https://doi.org/10.1093/jcr/ucac029), abstract only
- A ranking in high-school courses taken on a computer lowered results by 24%. The best students fell most: [study, 2015](https://doi.org/10.1093/qje/qjv021), abstract only
- Two free passes for a streak worked better than one, and three were no better than two: [talk with Duolingo's streak lead, 2024](https://raw.githubusercontent.com/ChatPRD/lennys-podcast-transcripts/main/episodes/jackson-shuttleworth/transcript.md). These are the company's own numbers, about coming back, not about learning

**Products I looked at**

- For freelancers: Fluenstra, FluentFreelancer
- English and language apps: Speak, ELSA, Loora, Praktika, Pingo, Langua, Fluently, Talkpal, DemoTime, OMate Learn
- Training for conversations and sales: Yoodli, NegoSim (negotiating, for example a freelancer's rate), Conversation Simulator, Talk Rehearsal

## Appendix F: for whoever builds this

### F.1 Changes in the code

**New**

| File | What it does |
|---|---|
| `proxy.ts` | Refreshes the session, redirects signed-out visitors, answers `401` for `/api` |
| `lib/supabase/client.ts`, `server.ts`, `admin.ts` | Browser client, per-request server client, and the client with the secret key. The last one is used in only three places: allowance, admin page, account deletion |
| `lib/data/*.ts` | Every read and write of agents, chats, messages and documents. Replaces `lib/storage.ts` |
| `lib/ai/models.ts`, `lib/ai/countries.ts`, `lib/ai/run.ts` | Model list with prices, the countries where OpenAI allows its services, and the only code that calls OpenAI |
| `app/(auth)/…`, `app/privacy/page.tsx` and `app/(app)/layout.tsx` | The sign-in screens, the privacy page, and one server check plus one load for all other pages. The layout also asks for the country and the tick box if they're missing, which is how invited people get to see them |
| `app/api/chat`, `documents/ask`, `account`, `admin/users` | Server routes |
| `components/import-dialog.tsx`, `lib/legacy-storage.ts` | The move described in 4.6. The second file reads the six old storage names and does nothing else |
| `.github/workflows/model-dates.yml` | Once a month, looks for the names in `lib/ai/models.ts` on [OpenAI's list of shutdowns](https://developers.openai.com/api/docs/deprecations.md) and fails if it finds one. GitHub then emails whoever set up the schedule. It may only look at the second column, "Affected model", because the current names are on that page too, as replacements. In a public repository, GitHub [stops such jobs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows) after 60 days without a change |

**Changed**

| File | What changes |
|---|---|
| [lib/store.ts](../lib/store.ts) | Same action names, but they now wait for the database: update the screen, save through `lib/data`, and undo and show an error if saving fails. Agents are the exception: save first, then update the screen. Two forms copy the agent into their text box [whenever it changes](../components/chat/system-prompt-sidebar.tsx#L27-L32), so an undo would wipe what the person had typed. `updateMessage` becomes two actions: one for streaming, in memory only, and one that saves an answer edited by hand. The first message saves the chat and the message in one step. Never saves whole lists. Empties itself on sign-out |
| [create dialog](../components/agents/create-agent-dialog.tsx#L74-L91), [agent card](../components/agents/agent-card.tsx), [prompt sidebar](../components/chat/system-prompt-sidebar.tsx), and the edit, chat and documents pages | Say "created", "updated" or "deleted" only after the save has worked. If it fails, the form stays filled in |
| The seven `loadFromStorage()` calls | Removed, because the layout loads once. For that, the six pages move into `app/(app)/`; their web addresses stay the same ([dashboard](../app/page.tsx#L33), [agents](../app/agents/page.tsx#L18), [edit agent](../app/agents/%5Bid%5D/edit/page.tsx#L43), [chat](../app/chat/page.tsx#L74), [documents](../app/rag/page.tsx#L40), [settings](../app/settings/page.tsx#L25), [old chat panel](../components/dashboard/chat-interface.tsx#L19)) |
| Empty chats, made in three places: [store](../lib/store.ts#L728), [chat page](../app/chat/page.tsx#L96-L115), ["new chat" button](../components/chat/chat-history-sidebar.tsx#L59-L62) | Opening an agent no longer creates an empty chat; the first message does. The button only clears the screen, and the page no longer jumps back to the newest chat |
| [app/chat/page.tsx](../app/chat/page.tsx#L195-L202) | Streams into memory instead of saving each piece |
| [chat titles](../app/api/openai/chat-title/route.ts) | The server makes the title right after it saves the first answer. The old route goes, and so does the [live model list](../app/api/openai/models/route.ts) |
| "API key missing" messages on the dashboard, create, chat and documents screens | Removed |
| [app/rag/page.tsx](../app/rag/page.tsx#L41) | Reads and writes the browser's storage by itself today, so it gets its own load and save. Asks through the server. The two [embedding calls](../app/rag/page.tsx#L74) go, because their result is thrown away |
| [app/settings/page.tsx](../app/settings/page.tsx) | API key fields and "stored in your browser" texts go; becomes the account page |
| [chat-history-sidebar.tsx](../components/chat/chat-history-sidebar.tsx#L52) | Searches in the database, because the browser no longer holds every message. Its message counts come from `message_count`, like those on the [dashboard](../app/page.tsx#L229) |
| [lib/web-search.ts](../lib/web-search.ts) | Moves to the server, corrected. It also stops [printing the full conversation](../lib/web-search.ts#L252) to the console |
| [app-shell.tsx](../components/app-shell.tsx#L29), [sidebar-nav.tsx](../components/sidebar-nav.tsx#L42) | A menu that works on phones, a Practice link, a sign-out button |
| [next.config.mjs](../next.config.mjs#L4) | Stops ignoring type errors when building |

**Traps, for whoever builds this**

- The store works out every chat title again from the messages [each time it loads](../lib/store.ts#L85-L118), and saves the result. With a list that has no messages yet, every title would become "New Chat". Load titles as they are stored.
- Add messages only through `add_message` and `create_chat` in appendix A. They hand out the places in a chat, also when two messages arrive at the same moment. Never number by `message_count`, because people can delete an answer in the middle.
- Call `lock_account()` first in every new database function that writes to more than one table. Without it, saving something and deleting the account can block each other at the same moment. If a deletion fails anyway, try it once more.
- The browser makes the id of every message. If the server already has that id, the message was sent twice: return the answer if there is one, and don't ask the AI again. If a question has no answer, the chat shows "Try again". That sends the same text with a new id, and `p_from` is the place of that question. A message that was edited gets a new id too.
- When someone closes the tab, the next write to the answer stream throws an error. Catch it, keep reading OpenAI's answer, and hand the whole job to Next.js with [`after()`](https://nextjs.org/docs/app/api-reference/functions/after). Without that, the answer is lost and the reservation is never settled.
- When someone edits an old message, reserve first. `add_message` removes the later messages and adds the new one in a single step, so a refusal can't cost anyone the rest of a chat.
- The robot check is one switch in Supabase for sign-up, sign-in, password reset and "send again". All four forms need it before you turn it on, or nobody can sign in.
- Supabase's `setAll(cookies, headers)` has a second argument. Copy those headers onto the response, or a cache could hand one person's session to another.
- The official guide's `response.cookies.setAll(...)` doesn't exist in Next.js. Copy cookies one at a time, also on redirects.
- Create the browser client inside effects and event handlers. At the top of a file it breaks the build when the settings are missing.
- Supabase returns at most 1,000 rows and doesn't tell you when it cut the list. Load long chats in pages.
- Filters with hundreds of ids fail because the address gets too long. Stay under 100.
- An update or delete that the access rules refuse gives no error; it just changes nothing. Check the number of rows.
- `getClaims()` is fast but can't see that someone was blocked or signed out. Use `getUser()` for account deletion and every admin action.
- Create the client with the secret key without the user's cookies. If their sign-in travels along, the normal access rules apply, and the admin page finds nothing.
- Before every request, the database checks whether the person is blocked (`refuse_blocked` in appendix A). That covers only Supabase's normal data requests, not its file storage or live updates. This app uses neither. If that changes, those need their own check.
- A write that the limits refuse still takes up disk space until Postgres has cleaned up. In my test that took less than two minutes. If somebody does it on purpose, block them.
- Use `POST` for streaming routes. Next.js versions before 16.5.2 have a security problem with streaming `GET` routes.
- Use zod 4.6.6 or newer to check the import, and give every list a maximum length. The installed zod 3 [can be crashed with a huge list](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), and there's no fixed version 3. A maximum length doesn't help there, because it still reads the whole list first. No file in the app uses zod today, so changing the version is easy.
- After the Next.js update, opening the development version from a phone needs `allowedDevOrigins` in `next.config.mjs`.
- v0.app pushes its own version of the code to this repository. Once this work starts, stop editing in v0 or disconnect it, or it can undo changes.

### F.2 Testing

| What | How |
|---|---|
| Database | The 110 checks behind appendix A, run on every change, on Postgres 17 like Supabase. They need no Docker and take seconds. They also create and delete accounts the way Supabase's own sign-in service does. Then the attacks one of the reviewers wrote: several hundred tries to reach another account, and requests that are too big, too many or broken. Then the same questions with two real accounts on the development project |
| Many requests at once | Nine checks on a real Postgres 17 server: reserving AI money, sending messages, editing, moving the same chat from two tabs, deleting an account while it is being used, and the daily limit |
| The three places with the secret key | Allowance, admin page and account deletion, each tried signed out, as a normal user and as a blocked user |
| Game rules | The 67 checks behind appendix B |
| Chat files | A script plays every possible way through each file and checks that every ending has its own text. The two sample files pass. Whether the text is true needs a person, for every ending and every first line |
| Moving old data | Real exported browser data, run twice, with broken items and a dropped connection in the middle |
| Streaming | One answer, cut at every possible point, must always give the same text. An error in the middle must show as an error, and closing the tab must not lose the answer |
| Sign-in | By hand on a phone and a computer: wrong code, expired code, unconfirmed account, address already used, the same address signed up twice with different passwords, invited user, blocked user |
| Main paths | A small set of automatic browser tests: sign up, chat, reload, sign out, sign in as someone else |
| AI judgment | The checks in 5.13, before release and after every model or instruction change |

### F.3 Small findings in the code

- **The README was out of date:** it said Next.js 14, browser storage, and linked to a file that didn't exist. *Corrected.*
- **The app is built with two different tools:** webpack while developing, Turbopack for the live site. Next.js 17 [drops webpack in early 2027](https://nextjs.org/blog/deprecating-webpack-support-as-nextjs-moves-to-turbopack), so `--webpack` has to go from the `dev` script by then. On the computer where this was built, the development version doesn't start with Turbopack, so it's still there.
- **Two packages were set to "latest"** in [package.json](../package.json), so an install could change without anyone noticing. *Corrected.*

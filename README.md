# AI Agent Builder

*Automatically synced with your [v0.app](https://v0.app) deployments*

[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com/developerdefi0782gmailcoms-projects/v0-ai-agent-builder)
[![Built with v0](https://img.shields.io/badge/Built%20with-v0.app-black?style=for-the-badge)](https://v0.app/chat/thLb4VPwlSs)

## Overview

This repository will stay in sync with your deployed chats on [v0.app](https://v0.app).
Any changes you make to your deployed app will be automatically pushed to this repository from [v0.app](https://v0.app).

**Please don't change this app in v0 any more.** v0 pushes its own copy of the code, which doesn't know the accounts and the English practice, and could undo them.

## Features

### 🎮 English practice
- Short chats with clients who remember you, and a look at what they really thought
- A map with 15 chapters, quick messages, and lines to keep for real chats
- [More about it](#english-practice)

### 🌐 OpenAI Web Search Integration
Enable real-time web search in your AI conversations! The AI Agent Builder now supports OpenAI's web search capability:

- **Toggle Web Search**: Click the Globe icon next to the chat input to enable/disable web search per message
- **Visual Indicators**: Answers that used web search show a "Web" badge and their sources
- **Current Information**: Get up-to-date answers with real-time data from the web
- **Smart Integration**: Works seamlessly with your existing agents

### 🤖 AI Agent Management
- Create and configure custom AI agents
- Set system prompts and model parameters
- Enable/disable features per agent (file upload, web search)

### 💬 Advanced Chat Interface
- Real-time streaming responses
- Chat history management
- Multiple conversations per agent
- Markdown support in messages

### 📚 RAG Pipeline
- Embed content from URLs and files
- Build custom knowledge bases
- Query embedded documents with AI

## Deployment

Your project is live at:

**[https://vercel.com/developerdefi0782gmailcoms-projects/v0-ai-agent-builder](https://vercel.com/developerdefi0782gmailcoms-projects/v0-ai-agent-builder)**

## Build your app

Continue building your app on:

**[https://v0.app/chat/thLb4VPwlSs](https://v0.app/chat/thLb4VPwlSs)**

## How It Works

1. Create and modify your project using [v0.app](https://v0.app)
2. Deploy your chats from the v0 interface
3. Changes are automatically pushed to this repository
4. Vercel deploys the latest version from this repository

## Quick Start

1. Clone this repository
2. Install the dependencies and start the app (needs Node.js 22 or newer and [pnpm](https://pnpm.io/installation)):
   ```bash
   pnpm install
   pnpm dev
   ```
3. Open http://localhost:3000 and add your OpenAI API key in Settings (with [accounts](#accounts), sign in instead)
4. Create an agent with web search enabled
5. Start chatting with web search capabilities!

Before you publish a change, run `pnpm test` and `pnpm build`. The build stops if the code has type errors.

The AI models that the app offers are listed in one place: [lib/ai/models.ts](./lib/ai/models.ts). On the 1st of every month, GitHub checks whether OpenAI has announced to switch one of them off. If so, it sends an email. If this repository is public, GitHub pauses the check after 60 days without a change to the project. You can switch it on again on the "Actions" page.

## Accounts

The app works in two ways:

| | Without accounts | With accounts |
|---|---|---|
| Switched on by | Nothing, this is the default | `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| Agents, chats, documents | In the browser | In Supabase, and only their owner can reach them |
| Who pays OpenAI | Everybody, with their own key | You, with one key on the server and a monthly limit per person |
| Users | None | Sign in, settings, download, deletion, and an admin page to invite, limit, block and delete |

When somebody signs in for the first time in a browser that holds old data, the app offers to move it into their account.

[supabase/README.md](./supabase/README.md) explains the setup step by step.

## English practice

A game for freelancers: short chats with invented clients, to train casual, everyday English. It needs [accounts](#accounts) and stands in the menu as "English practice".

- **Stories:** you answer a client in your own words. Then the screen turns around, and you read what the client was writing to somebody else at the same time. You can go back, change one message and see what happens.
- **Quick messages** take a minute. **Rescues** are chats that went wrong, and you save them. In the **chair swap**, you are the client.
- **My lines** and the **phrase book** hold lines to copy into real chats.

There is one new chapter a day. Nobody gets points or a level for their English. A star means that a chat worked at the first try, and hearts show how well a client knows you. The [plan](./data/supabase-and-english-practice-plan.md) says why.

| To change | Look here |
|---|---|
| Clients, chats, hints, phrases | [content/practice](./content/practice), only texts |
| When a chat goes well | [lib/practice/rules.ts](./lib/practice/rules.ts) |
| What the AI is told | [lib/practice/prompts.ts](./lib/practice/prompts.ts) |
| Colors and shapes of the app | [app/globals.css](./app/globals.css), [components/ui](./components/ui) |

After a change there, run `pnpm test`, and `pnpm check:practice` if it changes what the AI reads. The second one asks the real AI whether good answers work and bad ones don't. It needs `OPENAI_API_KEY` in `.env` or `.env.local` and costs about a dollar. `pnpm check:practice short` checks only the quick messages and rescues.

**For admins:** "Practice reports" in the menu shows how many people practice, and the messages where somebody tapped "That's unfair", without names.

### Test page without an account

`/try` holds two of the stories for people who have no account. The page only exists while the setting `TRY_CODES` is filled in, and only for people whose link carries one of those codes.

1. Add two settings, in Vercel or in the file `.env.local`:
   ```
   OPENAI_API_KEY=sk-...
   TRY_CODES=first-secret-code,second-secret-code
   ```
   Use a key from a separate OpenAI project with a hard spending limit, because you pay for the testers. Give each tester a code of their own. A code needs at least 8 letters or numbers.
2. Send each tester their link: `https://your-address/try?code=first-secret-code`. The second chat opens the next day.
3. At the end, testers press "Copy my chats" and send you the text.

Add `&open=both` to a link to see both chats at once.

## Technology Stack

- **Framework**: Next.js 16 with App Router
- **UI**: React + TailwindCSS + shadcn/ui
- **State Management**: Zustand
- **AI Integration**: OpenAI API
- **Accounts and data**: Supabase, or the browser's own storage without accounts

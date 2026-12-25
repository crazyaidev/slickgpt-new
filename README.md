# AI Agent Builder

*Automatically synced with your [v0.app](https://v0.app) deployments*

[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com/developerdefi0782gmailcoms-projects/v0-ai-agent-builder)
[![Built with v0](https://img.shields.io/badge/Built%20with-v0.app-black?style=for-the-badge)](https://v0.app/chat/thLb4VPwlSs)

## Overview

This repository will stay in sync with your deployed chats on [v0.app](https://v0.app).
Any changes you make to your deployed app will be automatically pushed to this repository from [v0.app](https://v0.app).

**Please don't change this app in v0 any more.** v0 pushes its own copy of the code, which doesn't know the accounts and the English practice, and could undo them.

## Features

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

## Test page for the English practice

`/try` holds two short chats with a client, to find out whether the game is fun and whether the AI judges messages fairly. The page only exists while the setting `TRY_CODES` is filled in, and only for people whose link carries one of those codes.

1. Add two settings, in Vercel or in the file `.env.local`:
   ```
   OPENAI_API_KEY=sk-...
   TRY_CODES=first-secret-code,second-secret-code
   ```
   Use a key from a separate OpenAI project with a hard spending limit, because you pay for the testers. Give each tester a code of their own. A code needs at least 8 letters or numbers.
2. Run `pnpm check:practice` (needs `.env.local`). It checks with the real AI that the same message gets the same reaction ten times, and that bad answers don't end well.
3. Send each tester their link: `https://your-address/try?code=first-secret-code`. The second chat opens the next day.
4. At the end, testers press "Copy my chats" and send you the text.

Add `&open=both` to a link to see both chats at once.

## Technology Stack

- **Framework**: Next.js 16 with App Router
- **UI**: React + TailwindCSS + shadcn/ui
- **State Management**: Zustand
- **AI Integration**: OpenAI API
- **Accounts and data**: Supabase, or the browser's own storage without accounts

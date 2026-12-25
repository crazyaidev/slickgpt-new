# Setting up Supabase

Accounts are switched on by two settings: the address of a Supabase project and its publishable key. Without them the app works as before, and everything stays in the browser.

Do steps 1 to 6 twice: first with a project for trying things out, later with the live one.

## 1. What you need first

- **An email service with a domain of your own**, for example [Resend](https://resend.com/docs/send-with-supabase-smtp). Without one, Supabase only sends emails to the members of your own team, and only two an hour. For another service, change three lines in [config.toml](./config.toml).
- **A project on [supabase.com](https://supabase.com/dashboard)**, in a region close to your users. Keep the database password.
- **An OpenAI key** from a separate project with a hard monthly limit, because this key pays for everybody.

## 2. Tell the program your address and email service

Make a file `supabase/.env`. It stays on your computer, because git ignores it.

```
APP_ADDRESS=http://localhost:3000
EMAIL_SENDER=hello@your-domain.com
EMAIL_KEY=re_...
```

For the live project, `APP_ADDRESS` is the address of the live app, such as `https://your-domain.com`. `EMAIL_KEY` is the key from the email service.

## 3. Set up the project

In the project's folder (this needs Node.js 22 or newer):

```bash
npx supabase@3 login             # opens the browser
npx supabase@3 link              # choose the project
npx supabase@3 config push       # the sign-in settings and the email texts
npx supabase@3 db push --remote  # the tables and the access rules
```

The last two show what they are going to change and ask before they do it. Use version 3: version 2 leaves out the setting that asks for the current password, and doesn't say so.

One setting isn't in that file. In the dashboard, open Authentication, then Audit Logs, and switch off "Write audit logs to the database". Otherwise the email addresses of deleted accounts stay in that log.

## 4. Give the app its settings

| Setting | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | "Connect" at the top of the dashboard |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Settings, API Keys. Starts with `sb_publishable_` |
| `SUPABASE_SECRET_KEY` | The same page. Starts with `sb_secret_`. It opens everybody's data, so it must never get into the code, a chat or an email |
| `OPENAI_API_KEY` | Your separate OpenAI project |

- **On your computer:** in the file `.env.local`, with the project for trying things out.
- **In Vercel:** the project for trying things out for "Preview", the live one for "Production". Then deploy again, because the app reads the first two only while it is being built.

As long as "Production" doesn't have the first two settings, the live app stays as it is, without accounts.

## 5. Become the admin

1. In the dashboard, open Authentication, then Users, and invite yourself ("Add user", then "Send invitation").
2. In the app, choose "Forgot password", enter that address, and set your password with the code from the email.
3. In the dashboard's SQL Editor, run this line with your address:

   ```sql
   update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}') || '{"role": "admin"}' where email = 'you@example.com';
   ```
4. Sign out of the app and in again. The menu now has an entry "Users". From here on, you invite people there.

## 6. Check that it works

- Invite a second address of yours, and join with it on a phone.
- Write a message, and reload the page.
- Open "English practice", and play the first story to the end.
- As admin, set that account's limit to $0. Its next message is refused. Set it back.
- Open `/admin/users` with that account. For it, the page must not exist.
- As admin, block the account. It's out at its next click. Unblock it.
- In that account's settings, download the data, then delete the account.

## Before you invite the first people

- Fill in the [privacy page](../app/privacy/page.tsx): the names at the top of the file. Let a lawyer read it.
- Switch the live project to Supabase's Pro plan. The free one has no backups and goes to sleep when nobody uses it.
- Take away the setting `TRY_CODES`. The test page `/try` is then gone.
- Switch on two-step sign-in for your accounts at Supabase, Vercel, OpenAI and GitHub.

## Before anyone can sign up

At first only people you invite can join. Opening it to everybody needs four more things:

1. **A robot check on the four sign-in forms**, for example Cloudflare Turnstile. It isn't built yet. Without it, one person with many email addresses can use up your whole OpenAI limit.
2. **A limit that outlives the account.** The monthly AI limit belongs to the account. Someone who deletes theirs and joins again with the same address starts with a full one. This isn't built yet either. Until then, only the hard limit at OpenAI stops them.
3. **More emails per hour:** `email_sent` in [config.toml](./config.toml), and a paid plan at the email service if more than 100 a day are likely.
4. **An answer from OpenAI.** Since November 2026 it wants to [approve apps](https://openai.com/policies/usage-policies/) that let other people use its models directly, and the agents may count as that.

Then set `enable_signup` in [config.toml](./config.toml) to `true`, and run `npx supabase@3 config push` again.

## When the database changes

1. Add a new file to [migrations](./migrations), such as `0005_something.sql`. Never change a file that has already run.
2. Run `pnpm test`. [One of the tests](../tests/database.test.ts) runs all the files and then tries to get at other people's data. It also fails if a new table is open to everybody.
3. Run `npx supabase@3 db push --remote`, first for the project for trying things out.
4. Run `pnpm db:types`, so that the app knows the new columns.

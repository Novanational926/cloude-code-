# Build and deploy College Academic RAG

## Deployable stack

- Next.js App Router, React, TypeScript, Tailwind CSS
- Supabase Auth, Postgres, private Storage, pgvector
- Google Gemini query expansion, embeddings, and grounded answers

## Required external setup

This application cannot be deployed without your own Supabase and Google AI credentials. Do not commit credentials.

1. Create a Supabase project and set the project URL and anon key in deployment environment variables.
2. In the Supabase SQL editor, run `supabase/schema.sql` once. It creates the tables, vector search function, RLS policies and storage buckets.
3. In Supabase Auth, enable Email OTP and Google (if wanted); configure the Site URL and redirect URLs to include `https://YOUR-DOMAIN/auth/callback` and `https://YOUR-DOMAIN/chat/*`.
4. Configure the deployment variables from `.env.example`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `ALLOWED_ADMIN_EMAILS`, and `NEXT_PUBLIC_APP_URL`. Service role and Gemini keys are server-only secrets.
5. Deploy the repository to Vercel (or another Next.js 15 Node hosting platform), set those environment variables for Preview and Production, then deploy the `production-ready` branch.
6. Run `npm ci`, `npm run typecheck`, and `npm run build` in CI before promoting a deployment.
7. Sign in as an address included in `ALLOWED_ADMIN_EMAILS`, create the first workspace, add its authorized authority addresses, upload indexed knowledge, then publish. A chatbot QR only becomes useful after publication.

## Routes

- `/admin/login`: authority sign-in; access is checked against the environment whitelist and workspace authorized-address lists.
- `/admin/dashboard`: protected control surface.
- `/chat/[collegeId]`: published workspace student profile registration and chat.

## Security and operations

Never expose `SUPABASE_SERVICE_ROLE_KEY` or `GEMINI_API_KEY` to client code. Use HTTPS in production, enable email confirmation, configure SMTP for reliable OTP delivery, and apply backups/retention policies in Supabase. Student login is email OTP; the profile requires name, roll and semester. All chat requests require an authenticated, workspace-bound student; retrieved sources and answers are audit logged.

## Verification status

A remote GitHub file writer cannot run npm installation, TypeScript, or a production build. Run the CI commands after the repository changes are committed and resolve any errors before treating the deployment as production-ready. Configure provider credentials and verify the Supabase Auth redirects before public launch.

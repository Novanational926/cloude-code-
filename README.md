# College Academic RAG

A production-oriented multi-tenant Next.js + Supabase academic RAG application.

## Setup

1. Create a Supabase project and enable the `pgvector` extension.
2. Copy `.env.example` to `.env.local` and set all values.
3. Run `supabase/schema.sql` in the Supabase SQL editor.
4. Create storage buckets `knowledge-documents` and `college-assets` as public or add signed URLs; the app expects both to exist.
5. In Supabase Authentication → URL Configuration, add `http://localhost:3000/auth/callback` and your deployed callback URL.
6. Run `npm install` and `npm run dev`.

## Routes

- `/admin/login` — restricted authority login
- `/admin/dashboard` — workspace, knowledge, students and audit portal
- `/chat/[collegeId]` — published student chatbot

The SQL migration installs pgvector, tables, indexes, RLS helpers, the vector RPC, and storage policies.

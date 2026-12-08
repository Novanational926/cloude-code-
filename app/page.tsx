import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-xl rounded-2xl border bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-semibold">College Academic RAG</h1>
        <p className="mt-3 text-slate-600">Institution-controlled knowledge assistants.</p>
        <Link href="/admin/login" className="mt-6 inline-block rounded-lg bg-slate-900 px-5 py-3 text-sm font-medium text-white">
          College Authority Login
        </Link>
      </div>
    </main>
  );
}

import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-6 py-16">
      <div className="rounded-xl border border-zinc-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Prowider Platform
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
          Lead Generation &amp; Automatic Distribution
        </h1>
        <p className="mt-3 text-sm leading-6 text-zinc-600">
          Skeleton deployment is active. Use the navigation links below as each
          phase is built.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Link
            href="/request-service"
            className="rounded-lg border border-zinc-200 p-4 transition hover:border-zinc-400 hover:bg-zinc-50"
          >
            <h2 className="font-semibold text-zinc-900">Request Service</h2>
            <p className="mt-1 text-xs text-zinc-600">
              Public customer enquiry form (Phase 3)
            </p>
          </Link>

          <Link
            href="/dashboard"
            className="rounded-lg border border-zinc-200 p-4 transition hover:border-zinc-400 hover:bg-zinc-50"
          >
            <h2 className="font-semibold text-zinc-900">Provider Dashboard</h2>
            <p className="mt-1 text-xs text-zinc-600">
              Live 8-provider lead &amp; quota view (Phase 5)
            </p>
          </Link>

          <Link
            href="/test-tools"
            className="rounded-lg border border-zinc-200 p-4 transition hover:border-zinc-400 hover:bg-zinc-50"
          >
            <h2 className="font-semibold text-zinc-900">Test Tools</h2>
            <p className="mt-1 text-xs text-zinc-600">
              Admin concurrency, webhook &amp; retry panel (Phase 7)
            </p>
          </Link>
        </div>

        <div className="mt-6 border-t border-zinc-100 pt-4 text-xs text-zinc-500">
          Health check endpoint:{" "}
          <Link href="/api/health" className="font-mono underline">
            /api/health
          </Link>
        </div>
      </div>
    </main>
  );
}

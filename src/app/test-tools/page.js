import { Suspense } from "react";
import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import TestToolsPanel from "@/components/TestToolsPanel";

export const metadata = {
  title: "Test tools — Prowider",
};

async function TestToolsAuthGate() {
  // Tell Next.js 16 Cache Components to defer until a live request arrives
  // before reading cookies() and checking token expiry via Date.now().
  await connection();
  const authenticated = await isAdminAuthenticated();
  return <TestToolsPanel initialAuthenticated={authenticated} />;
}

export default function TestToolsPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 rounded-xl border border-[#CBD5E1] bg-white px-5 py-4 shadow-[0_12px_30px_rgba(15,23,42,0.08)]">
        <h1 className="text-2xl font-bold tracking-tight text-[#0B132B]">
          Admin test tools
        </h1>
        <p className="mt-1 text-sm text-[#334155]">
          Protected dispatch panel for parallel lead generation, payment
          webhooks, provider controls, and recovery retries.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-8 text-center text-sm text-[#334155] shadow-[0_12px_30px_rgba(15,23,42,0.08)]">
            Checking admin session...
          </div>
        }
      >
        <TestToolsAuthGate />
      </Suspense>
    </main>
  );
}

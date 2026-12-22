import ProviderDashboard from "@/components/ProviderDashboard";

export const metadata = {
  title: "Provider Dashboard — Prowider",
};

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Provider Dashboard
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Live view of all 8 service providers, monthly quotas, lifetime lead
          counts, and assigned leads from MongoDB.
        </p>
      </div>

      <ProviderDashboard />
    </main>
  );
}

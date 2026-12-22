import ProviderDashboard from "@/components/ProviderDashboard";

export const metadata = {
  title: "Provider dashboard — Prowider",
};

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 rounded-xl border border-[#CBD5E1] bg-white px-5 py-4 shadow-[0_12px_30px_rgba(15,23,42,0.08)]">
        <h1 className="text-2xl font-bold tracking-tight text-[#0B132B]">
          Provider dispatch desk
        </h1>
        <p className="mt-1 text-sm text-[#334155]">
          Live capacity and assigned leads across all eight service providers.
        </p>
      </div>

      <ProviderDashboard />
    </main>
  );
}

import ProviderDashboard from "@/components/ProviderDashboard";

export const metadata = {
  title: "Provider dashboard — Prowider",
};

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 rounded-xl border border-[#D1D5DB] bg-white px-5 py-4 shadow-[0_12px_30px_rgba(17,24,39,0.06)]">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          Provider dispatch desk
        </h1>
        <p className="mt-1 text-sm text-[#4B5563]">
          Live capacity and assigned leads across all eight service providers.
        </p>
      </div>

      <ProviderDashboard />
    </main>
  );
}

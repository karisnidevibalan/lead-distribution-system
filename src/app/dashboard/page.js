import ProviderDashboard from "@/components/ProviderDashboard";

export const metadata = {
  title: "Provider dashboard — Prowider",
};

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 rounded-xl border border-[#C8D1DF] bg-transparent px-5 py-4">
        <h1 className="text-2xl font-bold tracking-tight text-[#14213D]">
          Provider dispatch desk
        </h1>
        <p className="mt-1 text-sm text-[#4A5568]">
          Live capacity and assigned leads across all eight service providers.
        </p>
      </div>

      <ProviderDashboard />
    </main>
  );
}

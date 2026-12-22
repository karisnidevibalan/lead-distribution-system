import RequestServiceForm from "@/components/RequestServiceForm";

export const metadata = {
  title: "Request a Service — Prowider",
};

export default function RequestServicePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Request a Service
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Submit your requirement below. Eligible service providers are assigned
          automatically.
        </p>
      </div>

      <RequestServiceForm />
    </main>
  );
}

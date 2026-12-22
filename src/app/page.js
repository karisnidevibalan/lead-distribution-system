import Image from "next/image";
import Link from "next/link";
import StatusLabel from "@/components/ui/StatusLabel";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-xl border border-[#D1D5DB] bg-white p-6 shadow-[0_12px_30px_rgba(17,24,39,0.06)] sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <StatusLabel tone="info" label="Dispatch desk" />

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
              Prowider Lead Distribution System
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#4B5563]">
              Submit customer service enquiries, monitor live provider capacity
              and lead delivery across all eight providers, or verify
              concurrency, payment webhooks, and retries.
            </p>
          </div>

          <div className="overflow-hidden rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] lg:col-span-5">
            <Image
              src="/images/dispatch-hub.jpg"
              alt="Central service dispatch hub routing customer requests to local service providers"
              width={1376}
              height={768}
              priority
              className="h-auto w-full object-cover"
            />
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Link
            href="/request-service"
            className="group rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] p-4 transition-colors hover:border-[#059669] hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
          >
            <h2 className="text-base font-semibold text-[#111827] group-hover:text-[#059669]">
              Request service
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#4B5563]">
              Public customer enquiry form with instant automatic routing.
            </p>
          </Link>

          <Link
            href="/dashboard"
            className="group rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] p-4 transition-colors hover:border-[#059669] hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
          >
            <h2 className="text-base font-semibold text-[#111827] group-hover:text-[#059669]">
              Provider dashboard
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#4B5563]">
              Live capacity slots and received leads for all eight providers.
            </p>
          </Link>

          <Link
            href="/test-tools"
            className="group rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] p-4 transition-colors hover:border-[#059669] hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
          >
            <h2 className="text-base font-semibold text-[#111827] group-hover:text-[#059669]">
              Test tools
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#4B5563]">
              Protected admin panel for concurrency, webhooks, and retries.
            </p>
          </Link>
        </div>

        <div className="mt-6 border-t border-[#E5E7EB] pt-4 text-xs text-[#4B5563]">
          Database health check:{" "}
          <Link
            href="/api/health"
            className="font-mono font-medium text-[#059669] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
          >
            /api/health
          </Link>
        </div>
      </div>
    </main>
  );
}

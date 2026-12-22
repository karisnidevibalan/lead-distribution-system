import Image from "next/image";
import Link from "next/link";
import StatusLabel from "@/components/ui/StatusLabel";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-6 shadow-[0_12px_30px_rgba(2,6,23,0.45)] sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <StatusLabel tone="info" label="Dispatch desk" />

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
              Prowider Lead Distribution System
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#CBD5E1]">
              Submit customer service enquiries, monitor live provider capacity
              and lead delivery across all eight providers, or verify
              concurrency, payment webhooks, and retries.
            </p>
          </div>

          <div className="overflow-hidden rounded-lg border border-[#1E293B] bg-[#1E293B] lg:col-span-5">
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
            className="group rounded-lg border border-[#1E293B] bg-[#1E293B]/70 p-4 transition-colors hover:border-[#14B8A6] hover:bg-[#134E4A]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6]"
          >
            <h2 className="text-base font-semibold text-[#F8FAFC] group-hover:text-[#14B8A6]">
              Request service
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#CBD5E1]">
              Public customer enquiry form with instant automatic routing.
            </p>
          </Link>

          <Link
            href="/dashboard"
            className="group rounded-lg border border-[#1E293B] bg-[#1E293B]/70 p-4 transition-colors hover:border-[#14B8A6] hover:bg-[#134E4A]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6]"
          >
            <h2 className="text-base font-semibold text-[#F8FAFC] group-hover:text-[#14B8A6]">
              Provider dashboard
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#CBD5E1]">
              Live capacity slots and received leads for all eight providers.
            </p>
          </Link>

          <Link
            href="/test-tools"
            className="group rounded-lg border border-[#1E293B] bg-[#1E293B]/70 p-4 transition-colors hover:border-[#14B8A6] hover:bg-[#134E4A]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6]"
          >
            <h2 className="text-base font-semibold text-[#F8FAFC] group-hover:text-[#14B8A6]">
              Test tools
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#CBD5E1]">
              Protected admin panel for concurrency, webhooks, and retries.
            </p>
          </Link>
        </div>

        <div className="mt-6 border-t border-[#1E293B] pt-4 text-xs text-[#CBD5E1]">
          Database health check:{" "}
          <Link
            href="/api/health"
            className="font-mono font-medium text-[#14B8A6] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6]"
          >
            /api/health
          </Link>
        </div>
      </div>
    </main>
  );
}

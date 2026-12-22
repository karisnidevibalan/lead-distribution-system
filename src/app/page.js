import Image from "next/image";
import Link from "next/link";
import StatusLabel from "@/components/ui/StatusLabel";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-xl border border-[#C8D1DF] bg-transparent p-6 sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <StatusLabel tone="info" label="Dispatch desk" />

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#14213D] sm:text-3xl">
              Prowider Lead Distribution System
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#4A5568]">
              Submit customer service enquiries, monitor live provider capacity
              and lead delivery across all eight providers, or verify
              concurrency, payment webhooks, and retries.
            </p>
          </div>

          <div className="overflow-hidden rounded-lg border border-[#C8D1DF] bg-transparent lg:col-span-5">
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
            className="group rounded-lg border border-[#C8D1DF] bg-transparent p-4 transition-colors hover:border-[#2747D9] hover:bg-[#14213D]/[0.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2747D9]"
          >
            <h2 className="text-base font-semibold text-[#14213D] group-hover:text-[#2747D9]">
              Request service
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#4A5568]">
              Public customer enquiry form with instant automatic routing.
            </p>
          </Link>

          <Link
            href="/dashboard"
            className="group rounded-lg border border-[#C8D1DF] bg-transparent p-4 transition-colors hover:border-[#2747D9] hover:bg-[#14213D]/[0.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2747D9]"
          >
            <h2 className="text-base font-semibold text-[#14213D] group-hover:text-[#2747D9]">
              Provider dashboard
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#4A5568]">
              Live capacity slots and received leads for all eight providers.
            </p>
          </Link>

          <Link
            href="/test-tools"
            className="group rounded-lg border border-[#C8D1DF] bg-transparent p-4 transition-colors hover:border-[#2747D9] hover:bg-[#14213D]/[0.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2747D9]"
          >
            <h2 className="text-base font-semibold text-[#14213D] group-hover:text-[#2747D9]">
              Test tools
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#4A5568]">
              Protected admin panel for concurrency, webhooks, and retries.
            </p>
          </Link>
        </div>

        <div className="mt-6 border-t border-[#E6EBF2] pt-4 text-xs text-[#4A5568]">
          Database health check:{" "}
          <Link
            href="/api/health"
            className="font-mono font-medium text-[#2747D9] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2747D9]"
          >
            /api/health
          </Link>
        </div>
      </div>
    </main>
  );
}

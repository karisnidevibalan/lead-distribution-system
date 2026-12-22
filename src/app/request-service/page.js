import Image from "next/image";
import RequestServiceForm from "@/components/RequestServiceForm";

export const metadata = {
  title: "Request a service — Prowider",
};

export default function RequestServicePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-col gap-4 rounded-xl border border-[#1E293B] bg-[#0F172A] p-4 shadow-[0_12px_30px_rgba(2,6,23,0.45)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Request a service
          </h1>
          <p className="mt-1 text-sm text-[#CBD5E1]">
            Share your requirement below and our dispatch desk will route it to
            eligible providers.
          </p>
        </div>

        <div className="shrink-0 overflow-hidden rounded-lg border border-[#1E293B] bg-[#1E293B] sm:w-44">
          <Image
            src="/images/dispatch-hub.jpg"
            alt="Service dispatch routing illustration"
            width={1376}
            height={768}
            className="h-24 w-full object-cover sm:h-24"
          />
        </div>
      </div>

      <RequestServiceForm />
    </main>
  );
}

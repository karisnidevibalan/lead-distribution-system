"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/request-service", label: "Request service" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/test-tools", label: "Test tools" },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="border-b border-[#D1D5DB] bg-white shadow-[0_4px_16px_rgba(17,24,39,0.04)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md text-base font-bold tracking-tight text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
        >
          <svg
            className="h-5 w-5 text-[#059669]"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="2"
              y="3"
              width="6"
              height="6"
              rx="1.5"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <rect
              x="12"
              y="2"
              width="6"
              height="4"
              rx="1"
              fill="currentColor"
            />
            <rect
              x="12"
              y="8"
              width="6"
              height="4"
              rx="1"
              fill="currentColor"
            />
            <rect
              x="12"
              y="14"
              width="6"
              height="4"
              rx="1"
              fill="currentColor"
            />
            <path
              d="M8 6H10.5M10.5 4V16M10.5 4H12M10.5 10H12M10.5 16H12"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span>Prowider</span>
        </Link>

        <nav
          aria-label="Primary"
          className="flex flex-wrap items-center gap-1.5 sm:gap-2"
        >
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669] ${
                  active
                    ? "bg-[#059669] text-white"
                    : "text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

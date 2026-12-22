import Image from "next/image";
import { Public_Sans, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";

const schibstedGrotesk = Schibsted_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-schibsted-grotesk",
  display: "swap",
});

const publicSans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public-sans",
  display: "swap",
});

export const metadata = {
  title: "Prowider — Lead Dispatch Desk",
  description:
    "Customer enquiry intake, atomic lead distribution, live provider dashboard, and payment webhook testing.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${schibstedGrotesk.variable} ${publicSans.variable} h-full antialiased`}
    >
      <body className="relative min-h-full flex flex-col bg-[#EEF1F5] text-[#14213D]">
        {/* Architectural blueprint backdrop fixed behind content; white surfaces keep text contrast crisp */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#EEF1F5]"
        >
          <Image
            src="/images/dispatch-backdrop.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-85"
          />
        </div>

        <Navbar />
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}

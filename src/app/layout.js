import "./globals.css";

export const metadata = {
  title: "Prowider — Lead Distribution System",
  description:
    "Customer enquiry intake, atomic lead distribution, live provider dashboard, and payment webhook testing.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-900 font-sans">
        {children}
      </body>
    </html>
  );
}

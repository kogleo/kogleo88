import type { Metadata } from "next"
import "@fontsource/geist-sans/400.css"
import "@fontsource/geist-sans/500.css"
import "@fontsource/geist-sans/600.css"
import "@fontsource/geist-sans/700.css"
import "@fontsource/geist-mono/400.css"
import "@fontsource/geist-mono/500.css"
import "./globals.css"
import { Providers } from "./providers"

export const metadata: Metadata = {
  title: "Kogleo88",
  description: "World Cup 2026 Group Stage Betting",
  icons: { icon: "/icon.png" },
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-[#050505] text-white min-h-[100dvh]">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}

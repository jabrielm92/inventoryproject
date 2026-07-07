import type { Metadata } from "next";
import "./globals.css";
import { auth } from "@/auth";
import Providers from "./providers";
import NavBar from "@/components/nav-bar";

export const metadata: Metadata = {
  title: "InvTrack",
  description: "Foodhub inventory scan tracker",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 font-sans">
        <Providers session={session}>
          {session?.user && <NavBar user={session.user} />}
          <main className="flex-1">{children}</main>
        </Providers>
      </body>
    </html>
  );
}

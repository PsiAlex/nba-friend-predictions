import type { Metadata } from "next";
import { Oswald, Inter } from "next/font/google";
import "./globals.css";
import TradeNotifications from "./components/TradeNotifications";

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-oswald",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Playoff Picks",
  description: "Friends-only NBA playoff prediction tracker",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${oswald.variable} ${inter.variable}`}>
        {children}
        <TradeNotifications />
      </body>
    </html>
  );
}

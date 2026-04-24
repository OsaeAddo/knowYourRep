import type { Metadata } from "next";
import "./globals.css";
import MobileNav from "@/components/MobileNav";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "KnowYourRep — Ghana Public Office Directory",
  description:
    "Find, learn about, and rate Ghana's Metropolitan, Municipal and District Chief Executives (MMDCEs). Civic accountability, powered by citizens.",
  keywords: ["Ghana", "MMDCEs", "DCE", "MCE", "local government", "accountability"],
  openGraph: {
    title: "KnowYourRep",
    description: "Ghana's public office accountability platform",
    locale: "en_GH",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="flag-stripe" />
        <MobileNav />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}

import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { NavigationProgress } from "@/components/NavigationProgress";
import PwaRegister from "@/components/PwaRegister/PwaRegister";
import localFont from "next/font/local";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const medium = localFont({
  src: "../public/fonts/BeaufortforLOL-Medium.otf",
  variable: "--font-medium",
  preload: true,
  display: "block",
});

export const metadata = {
  title: "League of Legends",
  description: "League of Legends Client Clone",
  manifest: "/manifest.webmanifest",
  themeColor: "#010a13",
  appleWebApp: {
    capable: true,
    title: "League",
  },
};

export default function RootLayout({ children }: { children: React.ReactElement }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/LOL_Icon_Rendered.png" />
        <link
          rel="preload"
          href="fonts/BeaufortforLOL-Bold.otf"
          as="font"
          type="font/otf"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="fonts/BeaufortforLOL-Medium.otf"
          as="font"
          type="font/otf"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="fonts/Spiegel-SemiBold.otf"
          as="font"
          type="font/otf"
          crossOrigin="anonymous"
        />
      </head>

      <body className={`${inter.variable} ${medium.variable}`}>
        <Providers>
          <>
            {children}
            <NavigationProgress />
            <PwaRegister />
          </>
        </Providers>
      </body>
    </html>
  );
}

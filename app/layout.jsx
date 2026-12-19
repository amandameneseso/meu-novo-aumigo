import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { ConvexClientProvider } from "@/providers/convexclientprovider";
import { NextSSRPlugin } from "@uploadthing/react/next-ssr-plugin";
import { extractRouterConfig } from "uploadthing/server";
import { ourFileRouter } from "./api/uploadthing/core";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

export const metadata = {
  title: "Caramelos Carentes - Dê a uma vida uma segunda chance",
  description:
    "Todo animal merece um lar cheio de amor. Encontre seu novo companheiro ou cadastre um pet para adoção no Caramelos Carentes.",
  applicationName: "Caramelos Carentes",
  openGraph: {
    siteName: "Caramelos Carentes",
    locale: "pt_BR",
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
      <html lang="pt-BR" className="scroll-smooth">
        <body
          className={`${inter.variable} ${playfair.variable} font-sans antialiased bg-background-50 text-neutral-900`}
        >
          <ConvexClientProvider>
            <NextSSRPlugin routerConfig={extractRouterConfig(ourFileRouter)} />
            {children}
          </ConvexClientProvider>
          <Toaster richColors />
        </body>
      </html>
    </ClerkProvider>
  );
}

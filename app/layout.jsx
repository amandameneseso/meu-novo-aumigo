import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { ConvexClientProvider } from "@/providers/convexclientprovider";
import { NextSSRPlugin } from "@uploadthing/react/next-ssr-plugin";
import { extractRouterConfig } from "uploadthing/server";
import { ourFileRouter } from "./api/uploadthing/core";
import { clerkLocalization } from "@/lib/clerk";
import {
  BASE_OPEN_GRAPH,
  DEFAULT_SHARE_IMAGE,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

export const metadata = {
  // links absolutos na prévia (WhatsApp, Instagram, Google)
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Caramelos Carentes - Dê a uma vida uma segunda chance",
    // páginas com título próprio: "Rex para adoção | Caramelos Carentes"
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Todo animal merece um lar cheio de amor. Encontre seu novo companheiro ou cadastre um pet para adoção no Caramelos Carentes.",
  applicationName: SITE_NAME,
  openGraph: {
    ...BASE_OPEN_GRAPH,
    images: [DEFAULT_SHARE_IMAGE],
  },
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider localization={clerkLocalization}>
      <html lang="pt-BR" className="scroll-smooth">
        <body
          className={`${inter.variable} ${bricolage.variable} bg-background-50 font-sans text-neutral-900 antialiased`}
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

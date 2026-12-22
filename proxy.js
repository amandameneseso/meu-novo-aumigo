import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { PUBLIC_DASHBOARD_ROUTES } from "./lib/public-routes";

const isPublicRoute = createRouteMatcher([
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/",
  "/api/uploadthing",
  "/robots.txt",
  "/sitemap.xml",
  // lista e página dos pets e perfil do doador (ver lib/public-routes.js)
  ...PUBLIC_DASHBOARD_ROUTES,
]);

export default clerkMiddleware(async (auth, req) => {
  // quem já está logado vai direto da página inicial para o painel,
  // antes de qualquer página carregar (a home continua estática)
  if (req.nextUrl.pathname === "/") {
    const { userId } = await auth();
    if (userId) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
  }

  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};

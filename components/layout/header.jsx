"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Bell, LogOut, Menu, Settings, User, X } from "lucide-react";
import { useUser, SignOutButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { figtree } from "@/app/fonts";
import LandingLogo from "@/components/landing/landing-logo";
import { signInHref, signUpHref } from "@/lib/public-routes";
import { cn } from "@/lib/utils";

const links = [
  { name: "Feed", href: "/dashboard" },
  { name: "Adotar", href: "/dashboard/discover" },
  { name: "Solicitações", href: "/dashboard/applications" },
  { name: "Doar pet", href: "/dashboard/add-pet" },
];

// visitantes (sem login) só veem as páginas públicas
const guestLinks = [
  { name: "Início", href: "/" },
  { name: "Adotar", href: "/dashboard/discover" },
];

const linkClass =
  "inline-flex min-h-11 items-center decoration-2 underline-offset-8 hover:underline";

// Cabeçalho do painel, com o menu principal. Perfil e configurações ficam no
// menu da foto. No celular os links abrem embaixo da logo.
export default function Header({ isSignedIn = true }) {
  const { user } = useUser();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const currentUser = useQuery(
    api.users.getCurrentUser,
    isSignedIn ? {} : "skip",
  );
  const unreadCount = useQuery(
    api.notifications.getUnreadCount,
    currentUser ? {} : "skip",
  );
  const unreadLabel = unreadCount > 99 ? "99+" : unreadCount;

  const navLinks = (isSignedIn ? links : guestLinks).map((item) => {
    const isCurrent = item.href === pathname;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={close}
        aria-current={isCurrent ? "page" : undefined}
        className={cn(
          linkClass,
          isCurrent ? "font-semibold underline" : "font-medium",
        )}
      >
        {item.name}
      </Link>
    );
  });

  return (
    <header
      className={`${figtree.className} text-ink-900 border-ink-100 sticky top-0 z-30 border-b bg-white`}
    >
      <div className="mx-auto max-w-7xl px-5 py-4 md:px-8">
        <div className="flex items-center gap-2 lg:gap-7">
          <div className="mr-auto">
            <LandingLogo
              href={isSignedIn ? "/dashboard" : "/"}
              className="max-sm:text-lg max-sm:leading-tight"
            />
          </div>

          <nav aria-label="Principal" className="hidden gap-7 lg:flex">
            {navLinks}
          </nav>

          {/* visitante: entrar ou criar conta e voltar para esta página */}
          {!isSignedIn && (
            <div className="hidden items-center gap-7 lg:flex">
              <Link
                href={signInHref(pathname)}
                className={`${linkClass} font-medium`}
              >
                Entrar
              </Link>
              <Link
                href={signUpHref(pathname)}
                className="bg-ink-900 hover:bg-ink-600 inline-flex min-h-11 items-center rounded-[10px] px-5 font-semibold text-white transition-colors"
              >
                Cadastre-se
              </Link>
            </div>
          )}

          {isSignedIn && (
            <div className="flex items-center gap-1 sm:gap-2">
              <Link
                href="/dashboard/notifications"
                onClick={close}
                aria-label={
                  unreadCount > 0
                    ? `Notificações, ${unreadLabel} não lidas`
                    : "Notificações"
                }
                className="hover:bg-background-100 relative flex size-11 items-center justify-center rounded-full"
              >
                <Bell className="size-[22px]" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="bg-primary-700 absolute top-0.5 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-xs font-semibold text-white">
                    {unreadLabel}
                  </span>
                )}
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Menu da conta"
                  className="flex size-11 items-center justify-center rounded-full"
                >
                  <Avatar className="size-10">
                    <AvatarImage src={user?.imageUrl || ""} alt="" />
                    <AvatarFallback className="bg-primary-200 font-semibold">
                      {user?.firstName?.[0] || "U"}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  className={`${figtree.className} text-ink-900 w-60 rounded-[10px] p-2`}
                  align="end"
                >
                  <DropdownMenuLabel className="font-normal">
                    <p className="truncate font-semibold">
                      {user?.fullName || user?.firstName || "Minha conta"}
                    </p>
                    <p className="text-ink-600 truncate text-sm">
                      {user?.emailAddresses[0]?.emailAddress}
                    </p>
                  </DropdownMenuLabel>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem asChild className="min-h-11 text-base">
                    <Link href="/dashboard/profile">
                      <User className="mr-1 size-4" />
                      Meu perfil
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="min-h-11 text-base">
                    <Link href="/dashboard/settings">
                      <Settings className="mr-1 size-4" />
                      Configurações
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  <SignOutButton>
                    <DropdownMenuItem className="min-h-11 text-base">
                      <LogOut className="mr-1 size-4" />
                      Sair
                    </DropdownMenuItem>
                  </SignOutButton>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}

          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="menu-do-painel"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            className="-mr-2.5 flex size-11 items-center justify-center lg:hidden"
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>

        <div
          id="menu-do-painel"
          className={open ? "flex flex-col pt-3 lg:hidden" : "hidden"}
        >
          <nav aria-label="Principal" className="flex flex-col items-start">
            {navLinks}
          </nav>
          {!isSignedIn && (
            <>
              <Link
                href={signInHref(pathname)}
                className={`${linkClass} font-medium`}
              >
                Entrar
              </Link>
              <Link
                href={signUpHref(pathname)}
                className="bg-ink-900 mt-2 inline-flex min-h-13 items-center justify-center rounded-[10px] px-5 font-semibold text-white"
              >
                Cadastre-se
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

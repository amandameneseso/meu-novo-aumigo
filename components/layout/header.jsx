"use client";

import { Button } from "../ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Badge } from "../ui/badge";
import { Menu, Bell, Settings, User, LogOut } from "lucide-react";
import { useUser, SignOutButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signInHref, signUpHref } from "@/lib/public-routes";

export default function Header({ onMenuClick, isSignedIn = true }) {
  const { user } = useUser();
  const pathname = usePathname();

  const currentUser = useQuery(
    api.users.getCurrentUser,
    isSignedIn ? {} : "skip",
  );
  const unreadCount = useQuery(
    api.notifications.getUnreadCount,
    currentUser ? {} : "skip",
  );

  return (
    <header className="fixed top-0 right-0 left-0 z-30 border-b border-gray-200 bg-white lg:left-64">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={onMenuClick}
          className="lg:hidden"
        >
          <Menu className="size-5" />
        </Button>

        <div className="flex-1"></div>

        {/* visitante: entrar ou criar conta e voltar para esta página */}
        {!isSignedIn && (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href={signInHref(pathname)}>Entrar</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href={signUpHref(pathname)}>Criar conta</Link>
            </Button>
          </div>
        )}

        {isSignedIn && (
          <div className="flex items-center space-x-4">
            {/* Notificações */}
            <Link href="/dashboard/notifications">
              <Button variant="ghost" size="sm" className="relative">
                <Bell className="size-5" />
                {unreadCount > 0 && (
                  <Badge
                    variant="destructive"
                    className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center px-1 text-xs"
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Badge>
                )}
              </Button>
            </Link>

            {/* Menu usuário */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative size-8 rounded-full"
                >
                  <Avatar className="size-8">
                    <AvatarImage
                      src={user?.imageUrl || ""}
                      alt={user?.fullName || "User"}
                    />
                    <AvatarFallback>
                      {user?.firstName?.[0] || "U"}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent className="w-56" align="end">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm leading-none font-medium">
                      {user?.fullName || `${user?.firstName} ${user?.lastName}`}
                    </p>
                    <p className="text-muted-foreground text-xs leading-none">
                      {user?.emailAddresses[0]?.emailAddress}
                    </p>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />

                <Link href="/dashboard/profile">
                  <DropdownMenuItem>
                    <User className="mr-2 size-4" />
                    <span>Perfil</span>
                  </DropdownMenuItem>
                </Link>

                <Link href="/dashboard/settings">
                  <DropdownMenuItem>
                    <Settings className="mr-2 size-4" />
                    <span>Configurações</span>
                  </DropdownMenuItem>
                </Link>

                <DropdownMenuSeparator />

                <SignOutButton>
                  <DropdownMenuItem>
                    <LogOut className="mr-2 size-4" />
                    <span>Sair</span>
                  </DropdownMenuItem>
                </SignOutButton>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
    </header>
  );
}

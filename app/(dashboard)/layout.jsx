"use client";

import { useUser } from "@clerk/nextjs";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import LoadingSpinner from "@/components/loading-spinner";
import { isPublicDashboardPath } from "@/lib/public-routes";

export default function DashboardLayout({ children }) {
  const { isSignedIn, isLoaded, user } = useUser();
  const { isAuthenticated } = useConvexAuth();
  const router = useRouter();
  const pathname = usePathname();
  // lista e página dos pets e perfil do doador abrem sem login
  const isPublicPage = isPublicDashboardPath(pathname);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const syncingUser = useRef(false);

  const createUser = useMutation(api.users.createUser);
  const currentUser = useQuery(
    api.users.getCurrentUser,
    isAuthenticated ? {} : "skip",
  );

  useEffect(() => {
    if (isLoaded && !isSignedIn && !isPublicPage) {
      router.push("/sign-in");
    }
  }, [isSignedIn, isLoaded, isPublicPage, router]);

  // Cria o registro no Convex no primeiro acesso e mantém o e-mail e a foto
  // iguais aos do Clerk (ex.: a pessoa trocou o e-mail no Clerk). Só roda
  // quando o Convex já recebeu o token (isAuthenticated) e a busca terminou
  // (undefined = ainda carregando; null = ainda sem cadastro).
  const clerkEmail = user?.primaryEmailAddress?.emailAddress;
  const clerkImage = user?.imageUrl;
  useEffect(() => {
    if (!isAuthenticated || !user || currentUser === undefined) return;
    if (syncingUser.current) return;
    // conta sendo excluída em Configurações: não recriar o perfil
    if (sessionStorage.getItem("deletingAccount")) return;

    const outOfSync =
      currentUser === null ||
      (clerkEmail && clerkEmail !== currentUser.email) ||
      (clerkImage && clerkImage !== currentUser.profileImage);
    if (!outOfSync) return;

    syncingUser.current = true;
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
    createUser({
      email: clerkEmail || undefined,
      name: user.fullName || fullName || undefined,
      profileImage: clerkImage || undefined,
    }).finally(() => {
      syncingUser.current = false;
    });
  }, [isAuthenticated, user, currentUser, clerkEmail, clerkImage, createUser]);

  if (!isLoaded || (!isSignedIn && !isPublicPage)) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-gray-50 lg:flex">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isSignedIn={isSignedIn}
      />
      <div className="lg:flex-1">
        <Header
          onMenuClick={() => setSidebarOpen(true)}
          isSignedIn={isSignedIn}
        />
        <main className="pt-16">{children}</main>
      </div>
    </div>
  );
}

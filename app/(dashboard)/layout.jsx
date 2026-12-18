"use client";

import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import LoadingSpinner from "@/components/loading-spinner";

export default function DashboardLayout({ children }) {
  const { isSignedIn, isLoaded, user } = useUser();
  const { isAuthenticated } = useConvexAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const creatingUser = useRef(false);

  const createUser = useMutation(api.users.createUser);
  const currentUser = useQuery(
    api.users.getCurrentUser,
    isAuthenticated ? {} : "skip",
  );

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/sign-in");
    }
  }, [isSignedIn, isLoaded, router]);

  // Cria o registro no Convex no primeiro acesso. Só roda quando o Convex já
  // recebeu o token do Clerk (isAuthenticated) e a busca terminou sem achar
  // o usuário (null; undefined significa "ainda carregando").
  useEffect(() => {
    if (!isAuthenticated || !user || currentUser !== null) return;
    if (creatingUser.current) return;
    // conta sendo excluída em Configurações: não recriar o perfil
    if (sessionStorage.getItem("deletingAccount")) return;

    creatingUser.current = true;
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
    createUser({
      email: user.primaryEmailAddress?.emailAddress || undefined,
      name: user.fullName || fullName || undefined,
      profileImage: user.imageUrl || undefined,
    }).finally(() => {
      creatingUser.current = false;
    });
  }, [isAuthenticated, user, currentUser, createUser]);

  if (!isLoaded || !isSignedIn) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-gray-50 lg:flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:flex-1">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main className="pt-16">{children}</main>
      </div>
    </div>
  );
}
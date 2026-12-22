"use client";

import { useEffect } from "react";
import ErrorScreen, { HomeButton } from "@/components/error-screen";
import { Button } from "@/components/ui/button";

// Erro inesperado numa página fora do painel (o painel tem o próprio:
// app/(dashboard)/dashboard/error.jsx). Erros no layout raiz caem no
// app/global-error.jsx.
export default function Error({ error, retry, unstable_retry, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const tryAgain = retry ?? unstable_retry ?? reset;

  return (
    <main className="min-h-screen bg-gray-50">
      <ErrorScreen
        title="Algo deu errado"
        description="Não foi possível carregar esta página. Tente de novo em instantes."
      >
        <Button onClick={() => tryAgain()}>Tentar de novo</Button>
        <HomeButton />
      </ErrorScreen>
    </main>
  );
}

"use client";

import { useEffect } from "react";
import ErrorScreen, { PetsButton } from "@/components/error-screen";
import { Button } from "@/components/ui/button";

// Erro inesperado numa página do painel: o menu e o topo continuam na tela.
export default function DashboardError({
  error,
  retry,
  unstable_retry,
  reset,
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const tryAgain = retry ?? unstable_retry ?? reset;

  return (
    <ErrorScreen
      title="Algo deu errado"
      description="Não foi possível carregar esta página. Tente de novo em instantes."
    >
      <Button onClick={() => tryAgain()}>Tentar de novo</Button>
      <PetsButton variant="outline" />
    </ErrorScreen>
  );
}

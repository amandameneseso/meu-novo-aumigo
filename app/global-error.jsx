"use client";

import Link from "next/link";
import "./globals.css";

// Último recurso: erro no layout raiz. Substitui o layout inteiro, então
// tem o próprio <html> e <body> e não usa providers (Clerk, Convex) nem os
// componentes do site (só o Link do Next).
export default function GlobalError({ retry, unstable_retry, reset }) {
  const tryAgain = retry ?? unstable_retry ?? reset;

  return (
    <html lang="pt-BR">
      <body className="flex min-h-screen items-center justify-center bg-gray-50 p-6 font-sans">
        <title>Algo deu errado | Caramelos Carentes</title>
        <div className="max-w-md text-center">
          <h1 className="mb-3 text-2xl font-bold text-gray-900">
            Algo deu errado
          </h1>
          <p className="mb-8 text-gray-600">
            O site não conseguiu carregar. Tente de novo em instantes.
          </p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => tryAgain()}
              className="rounded-md bg-orange-500 px-4 py-2 font-medium text-white hover:bg-orange-600"
            >
              Tentar de novo
            </button>
            <Link
              href="/"
              className="rounded-md border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 hover:bg-gray-100"
            >
              Voltar ao início
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}

import Link from "next/link";
import { PawPrint } from "lucide-react";
import { Button } from "./ui/button";

// Visual comum das páginas de erro e 404 (app/not-found.jsx, app/error.jsx
// e app/(dashboard)/dashboard/error.jsx).
export default function ErrorScreen({ code, title, description, children }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-orange-100">
          <PawPrint className="size-8 text-orange-500" />
        </div>
        {code && (
          <p className="mb-2 text-sm font-semibold tracking-wide text-orange-500">
            {code}
          </p>
        )}
        <h1 className="mb-3 text-2xl font-bold text-gray-900">{title}</h1>
        <p className="mb-8 text-gray-600">{description}</p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          {children}
        </div>
      </div>
    </div>
  );
}

export function HomeButton({ variant = "outline" }) {
  return (
    <Button variant={variant} asChild>
      <Link href="/">Voltar ao início</Link>
    </Button>
  );
}

export function PetsButton({ variant = "default" }) {
  return (
    <Button variant={variant} asChild>
      <Link href="/dashboard/discover">Ver pets para adoção</Link>
    </Button>
  );
}

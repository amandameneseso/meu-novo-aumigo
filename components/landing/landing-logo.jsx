import Link from "next/link";
import { PawPrint } from "lucide-react";
import { cn } from "@/lib/utils";

export default function LandingLogo({ href = "/", className }) {
  return (
    <Link
      href={href}
      className={cn(
        "font-heading inline-flex min-h-11 items-center gap-2.5 text-xl font-bold",
        className,
      )}
    >
      <PawPrint
        className="text-primary-500 size-7"
        strokeWidth={2.4}
        aria-hidden="true"
      />
      Caramelos Carentes
    </Link>
  );
}

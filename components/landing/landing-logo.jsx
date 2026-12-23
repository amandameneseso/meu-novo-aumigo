import Link from "next/link";
import { PawPrint } from "lucide-react";

export default function LandingLogo() {
  return (
    <Link
      href="/"
      className="font-heading inline-flex min-h-11 items-center gap-2.5 text-xl font-bold"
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

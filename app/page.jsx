import { Figtree } from "next/font/google";
import LandingPage from "@/components/landing/landing-page";

const figtree = Figtree({ subsets: ["latin"] });

// Componente de servidor: a landing vem pronta no HTML. Quem está logado é
// redirecionado para /dashboard antes, no proxy.js.
export default function Home() {
  return (
    <div className={figtree.className}>
      <LandingPage />
    </div>
  );
}

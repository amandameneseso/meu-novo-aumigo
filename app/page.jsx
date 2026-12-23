import LandingPage from "@/components/landing/landing-page";
import { figtree } from "./fonts";

// Componente de servidor: a landing vem pronta no HTML. Quem está logado é
// redirecionado para /dashboard antes, no proxy.js.
export default function Home() {
  return (
    <div className={figtree.className}>
      <LandingPage />
    </div>
  );
}

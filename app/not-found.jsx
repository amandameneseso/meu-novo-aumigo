import ErrorScreen, { HomeButton, PetsButton } from "@/components/error-screen";

export const metadata = {
  title: "Página não encontrada",
};

// Endereço que não existe no site (ou notFound() chamado numa página).
export default function NotFound() {
  return (
    <main className="min-h-screen bg-gray-50">
      <ErrorScreen
        code="Erro 404"
        title="Página não encontrada"
        description="O endereço pode estar errado ou a página foi removida. Que tal conhecer os pets que estão esperando um lar?"
      >
        <PetsButton />
        <HomeButton />
      </ErrorScreen>
    </main>
  );
}

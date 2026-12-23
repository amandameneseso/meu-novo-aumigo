import LandingLogo from "@/components/landing/landing-logo";

// Tela dividida das páginas de entrar e de cadastro: formulário do Clerk à
// esquerda e painel com foto à direita, do tamanho da tela e parado enquanto
// o formulário rola. No celular fica só o formulário.
export default function AuthPage({ children, panel, panelClassName }) {
  return (
    <div className="text-ink-900 grid min-h-screen bg-white lg:grid-cols-2">
      <main className="flex min-w-0 flex-col px-5 pt-4 pb-10 md:px-8">
        <div>
          <LandingLogo />
        </div>
        <div className="m-auto w-full max-w-[420px] py-10">{children}</div>
      </main>
      <aside
        className={`hidden flex-col items-center gap-12 px-12 pt-16 lg:sticky lg:top-0 lg:flex lg:h-screen lg:self-start ${panelClassName}`}
      >
        {panel}
      </aside>
    </div>
  );
}

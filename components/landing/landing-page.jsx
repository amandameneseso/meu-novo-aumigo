import Image from "next/image";
import Link from "next/link";
import DonationForm from "./donation-form";
import LandingHeader from "./landing-header";
import LandingLogo from "./landing-logo";
import LatestPets from "./latest-pets";

// Números da plataforma. A seção só aparece quando houver números reais aqui.
// Exemplo: { value: "120", label: "famílias conectadas" }
const STATS = [];

// Depoimentos de quem adotou. A seção (e o link no menu) só aparece quando
// houver depoimentos reais aqui. A foto fica em public/images.
// Exemplo: { name: "Ana", pet: "Luna", image: "/images/ana-e-luna.jpg", quote: "..." }
const STORIES = [];

const NAV_LINKS = [
  { href: "#animais", label: "Adotar" },
  { href: "#como-funciona", label: "Como funciona" },
  ...(STORIES.length > 0 ? [{ href: "#historias", label: "Histórias" }] : []),
  { href: "#voluntariar", label: "Voluntariar" },
];

const STEPS = [
  {
    title: "Navegue pelos animais",
    text: "Encontre um pet que combine com seu estilo de vida e personalidade.",
  },
  {
    title: "Candidate-se para adotar",
    text: "Preencha um formulário simples para o tutor conhecer você.",
  },
  {
    title: "Leve para casa",
    text: "Conheça seu novo melhor amigo e finalize a adoção.",
  },
];

// TODO: os links "#" ainda não têm página
const FOOTER_COLUMNS = [
  {
    title: "Adotar",
    links: [
      { href: "/dashboard/discover?tipo=cachorro", label: "Cães disponíveis" },
      { href: "/dashboard/discover?tipo=gato", label: "Gatos disponíveis" },
      { href: "#como-funciona", label: "Processo de adoção" },
      { href: "#", label: "Taxas de adoção" },
    ],
  },
  {
    title: "Participe",
    links: [
      { href: "#doar", label: "Doar" },
      { href: "#voluntariar", label: "Voluntariar" },
      { href: "#", label: "Lar temporário" },
      { href: "#", label: "Eventos" },
    ],
  },
  {
    title: "Contato",
    links: [
      {
        href: "mailto:contato@carameloscarentes.org",
        label: "contato@carameloscarentes.org",
      },
      { href: "#", label: "Instagram" },
      { href: "#", label: "Facebook" },
      { href: "#", label: "Twitter" },
    ],
  },
];

const containerClass = "mx-auto max-w-7xl px-5 md:px-8";
const buttonClass =
  "bg-ink-900 hover:bg-ink-600 inline-flex min-h-13 items-center justify-center rounded-[10px] px-7 font-semibold text-white transition-colors";
const textLinkClass =
  "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";

function SectionHeading({ title, children }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h2 className="font-heading text-[32px] leading-[1.1] font-bold tracking-[-0.015em] text-balance lg:text-[44px]">
        {title}
      </h2>
      <p className="max-w-[480px] text-lg md:text-[19px]">{children}</p>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="text-ink-900 min-h-screen bg-white">
      <LandingHeader links={NAV_LINKS} />

      <main>
        {/* Abertura */}
        <section className="bg-primary-500">
          <div
            className={`${containerClass} flex flex-col lg:flex-row lg:items-end lg:gap-16`}
          >
            <div className="flex flex-1 flex-col gap-6 pt-14 pb-10 lg:self-center lg:py-18">
              <h1 className="font-heading text-[clamp(44px,6vw,84px)] leading-none font-bold tracking-[-0.025em] text-balance">
                Dê a uma vida uma segunda chance
              </h1>
              <p className="max-w-[460px] text-lg md:text-xl">
                Adotar é um ato de amor que transforma todas as vidas ao redor.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-7 gap-y-3">
                <Link href="/dashboard/discover" className={buttonClass}>
                  Quero adotar
                </Link>
                <Link href="/sign-up" className={textLinkClass}>
                  Quero doar um pet
                </Link>
              </div>
            </div>
            <div className="relative mx-auto h-[380px] w-full max-w-[540px] overflow-hidden rounded-t-full sm:h-[560px] lg:mx-0 lg:mt-14 lg:w-[44%]">
              <Image
                // Foto: Meet Gada, Unsplash (licença gratuita)
                src="/images/hero-vira-lata.jpg"
                alt="Um filhote vira-lata caramelo sentado no chão de cimento, olhando de lado"
                fill
                preload
                sizes="(max-width: 540px) 100vw, 540px"
                className="object-cover object-[50%_70%]"
              />
            </div>
          </div>
        </section>

        {/* Números */}
        {STATS.length > 0 && (
          <section
            aria-label="Nossos números"
            className={`${containerClass} grid gap-8 pt-14 sm:grid-cols-3`}
          >
            {STATS.map((stat) => (
              <p key={stat.label} className="flex flex-col gap-1">
                <span className="font-heading text-[40px] leading-tight font-bold">
                  {stat.value}
                </span>
                <span className="text-ink-600 text-[17px]">{stat.label}</span>
              </p>
            ))}
          </section>
        )}

        {/* Pets disponíveis mais recentes */}
        <section
          id="animais"
          className={`${containerClass} flex flex-col gap-10 py-16 lg:py-24`}
        >
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <SectionHeading title="Pequenas patinhas, grandes histórias">
              Eles estão esperando por um lar.
            </SectionHeading>
            <Link
              href="/dashboard/discover"
              className={`${textLinkClass} text-primary-700 hover:text-ink-900`}
            >
              Ver todos os animais
            </Link>
          </div>
          <LatestPets />
        </section>

        {/* Como funciona */}
        <section id="como-funciona" className="bg-primary-100">
          <div
            className={`${containerClass} flex flex-col gap-12 py-16 lg:py-22`}
          >
            <SectionHeading title="A jornada para casa">
              Adotar um amigo é mais fácil do que você pensa.
            </SectionHeading>
            <ol className="grid gap-10 md:grid-cols-3 md:gap-12">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex flex-col gap-2.5">
                  <span
                    aria-hidden="true"
                    className="font-heading text-primary-700 text-[64px] leading-none font-bold"
                  >
                    {i + 1}
                  </span>
                  <h3 className="font-heading text-2xl leading-tight font-bold">
                    {step.title}
                  </h3>
                  <p className="max-w-[340px] text-[17px]">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Histórias */}
        {STORIES.length > 0 && (
          <section
            id="historias"
            className={`${containerClass} flex flex-col gap-10 py-16 lg:py-24`}
          >
            <SectionHeading title="Começos felizes">
              Famílias que encontraram a peça que faltava.
            </SectionHeading>
            <div className="grid gap-x-7 gap-y-10 md:grid-cols-3">
              {STORIES.map((story) => (
                <figure key={story.name} className="flex flex-col gap-4">
                  <div className="bg-background-100 relative aspect-4/3 overflow-hidden rounded-[10px]">
                    <Image
                      src={story.image}
                      alt={`${story.name} com ${story.pet}`}
                      fill
                      sizes="(max-width: 768px) 100vw, 400px"
                      className="object-cover"
                    />
                  </div>
                  <blockquote className="text-lg">{story.quote}</blockquote>
                  <figcaption className="flex flex-col">
                    <span className="font-semibold">{story.name}</span>
                    <span className="text-ink-600">Adotou {story.pet}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* Doação */}
        <section id="doar" className="bg-ink-900 text-white">
          <div
            className={`${containerClass} grid items-center gap-10 py-16 lg:grid-cols-2 lg:gap-20 lg:py-22`}
          >
            <SectionHeading title="Cada real salva uma história">
              Sua doação ajuda a cuidar dos animais até eles encontrarem uma
              família.
            </SectionHeading>
            <DonationForm />
          </div>
        </section>

        {/* Voluntariado e novidades */}
        <section id="voluntariar" className="bg-sage">
          <div
            className={`${containerClass} grid items-center gap-8 py-16 lg:grid-cols-2 lg:gap-20 lg:py-22`}
          >
            <div className="flex flex-col items-start gap-3">
              <SectionHeading title="Junte-se à nossa comunidade">
                Seja voluntário, ofereça um lar temporário ou acompanhe as
                novidades por email.
              </SectionHeading>
              <a href="#" className={textLinkClass}>
                Conhecer o voluntariado
              </a>
            </div>
            {/* TODO: o cadastro de email ainda não é salvo em lugar nenhum */}
            <div>
              <label htmlFor="email-novidades" className="font-semibold">
                Seu email
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="email-novidades"
                  type="email"
                  autoComplete="email"
                  className="border-secondary-600 h-13 min-w-0 shrink-0 rounded-[10px] border bg-white px-4 sm:shrink sm:grow"
                />
                <button type="button" className={buttonClass}>
                  Receber novidades
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer
        className={`${containerClass} text-ink-600 flex flex-col gap-12 pt-16 pb-8`}
      >
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="text-ink-900 col-span-2 flex flex-col items-start gap-2 lg:col-span-1">
            <LandingLogo />
            <p className="text-ink-600">
              Cada vida importa, cada história conta.
            </p>
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <div
              key={column.title}
              className="last:col-span-2 lg:last:col-span-1"
            >
              <h3 className="text-ink-900 mb-1 font-semibold">
                {column.title}
              </h3>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="hover:text-ink-900 inline-flex min-h-10 items-center hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-ink-100 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t pt-5 text-[15px]">
          <p>© {new Date().getFullYear()} Caramelos Carentes</p>
          <div className="flex flex-wrap gap-x-7">
            <a href="#" className="inline-flex min-h-11 items-center underline">
              Política de privacidade
            </a>
            <a href="#" className="inline-flex min-h-11 items-center underline">
              Termos de uso
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

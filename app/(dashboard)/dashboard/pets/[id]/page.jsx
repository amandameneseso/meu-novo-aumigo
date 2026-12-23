"use client";

import { useQuery } from "convex/react";
import { ArrowLeft, User } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { figtree } from "@/app/fonts";
import ApplicationStatusBadge from "@/components/application-status-badge";
import LoadingSpinner from "@/components/loading-spinner";
import PetGallery from "@/components/pet-gallery";
import PetTile from "@/components/pet-tile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { api } from "@/convex/_generated/api";
import { signInHref } from "@/lib/public-routes";
import { buttonClass, textLinkClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const OTHER_PETS = 4;

const pageClass = `${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`;
const wrapClass = "mx-auto max-w-[1120px] px-5 pt-4 pb-20 md:px-8";
const sectionTitleClass = "font-heading text-2xl leading-tight font-bold";
const linkClass = `${textLinkClass} text-primary-700 hover:text-ink-900`;
const wideButtonClass = cn(buttonClass, "min-h-12 w-full text-center");

// só a primeira letra maiúscula: "bolinha de neve" vira "Bolinha de neve"
const displayName = (name) => name.charAt(0).toUpperCase() + name.slice(1);

const yesNo = (value) => (value ? "Sim" : "Não");
const formatBRL = (value) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Situação do pet, em uma frase. O processo de adoção tem prioridade sobre a
// disponibilidade, como no PetStatusBadge.
function petStatus(pet) {
  if (pet.adoptionState === "adotado")
    return { text: "Já encontrou um lar", className: "text-ink-600" };
  if (pet.adoptionState === "em_processo")
    return { text: "Em processo de adoção", className: "text-amber-800" };
  if (!pet.isAvailable)
    return { text: "Indisponível para adoção", className: "text-ink-600" };
  return { text: "Disponível para adoção", className: "text-secondary-700" };
}

function Facts({ items }) {
  return (
    <dl className="border-ink-100 border-t">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="border-ink-100 flex justify-between gap-4 border-b py-2.5 text-[15px]"
        >
          <dt className="text-ink-600">{label}</dt>
          <dd className="min-w-0 text-right font-semibold break-words first-letter:uppercase">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// O que a pessoa pode fazer: editar (dono), acompanhar o pedido já enviado,
// entrar (visitante) ou pedir para adotar.
function PetActions({ pet, article, currentUser, application }) {
  if (currentUser && pet.ownerId === currentUser._id) {
    return (
      <Link
        href={`/dashboard/pets/${pet._id}/edit`}
        className={wideButtonClass}
      >
        Editar detalhes do pet
      </Link>
    );
  }

  // ainda buscando se já existe um pedido: não oferecer o botão antes da hora
  if (currentUser && application === undefined) {
    return (
      <div className="bg-background-100 h-14 animate-pulse rounded-[10px]" />
    );
  }

  const applicationBox = application && (
    <div className="border-ink-100 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[10px] border p-5">
      <div className="flex flex-col items-start gap-1.5">
        <p className="font-semibold">Seu pedido de adoção</p>
        <ApplicationStatusBadge status={application.status} />
        <p className="text-ink-600">
          Enviado em{" "}
          {new Date(application.createdAt).toLocaleDateString("pt-BR")}
        </p>
      </div>
      <Link
        href={`/dashboard/applications/${application._id}`}
        className={linkClass}
      >
        Ver solicitação
      </Link>
    </div>
  );

  // depois de cancelada ou encerrada, a pessoa pode pedir de novo
  const canApplyAgain =
    !application || ["cancelada", "encerrada"].includes(application.status);
  if (!canApplyAgain) return applicationBox;

  if (pet.adoptionState || !pet.isAvailable) {
    return (
      <>
        {applicationBox}
        <Link href="/dashboard/discover" className={wideButtonClass}>
          Ver outros pets
        </Link>
      </>
    );
  }

  const adoptHref = `/dashboard/pets/${pet._id}/adopt`;
  return (
    <>
      {applicationBox}
      <div className="flex flex-col gap-2">
        {/* visitante: entra (ou cria a conta) e volta para o formulário */}
        <Link
          href={currentUser ? adoptHref : signInHref(adoptHref)}
          className={wideButtonClass}
        >
          {currentUser ? (
            <span>
              Quero adotar {article} {displayName(pet.name)}
            </span>
          ) : (
            "Entrar para adotar"
          )}
        </Link>
        <p className="text-ink-600">
          {currentUser
            ? "Seu pedido vai direto para quem está doando."
            : "Para enviar o pedido, você precisa de uma conta."}
        </p>
      </div>
    </>
  );
}

function OtherPets({ petId, isSignedIn }) {
  // com login, as recomendações (que já deixam de fora os pets da própria
  // pessoa); sem login, os mais recentes
  const recommended = useQuery(
    api.pets.getRecommendedPets,
    isSignedIn ? {} : "skip",
  );
  const latest = useQuery(
    api.pets.getLatestPets,
    isSignedIn ? "skip" : { limit: OTHER_PETS + 1 },
  );
  const pets = (isSignedIn ? recommended : latest)
    ?.filter((pet) => pet._id !== petId && !pet.myApplication)
    .slice(0, OTHER_PETS);

  if (!pets?.length) return null;

  return (
    <section className="mt-20 flex flex-col gap-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="font-heading text-[32px] leading-tight font-bold">
          Conheça também
        </h2>
        <Link href="/dashboard/discover" className={linkClass}>
          Ver todos os pets
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-7 lg:grid-cols-4">
        {pets.map((pet) => (
          <PetTile key={pet._id} pet={pet} />
        ))}
      </div>
    </section>
  );
}

export default function PetPage() {
  const { id } = useParams();
  const router = useRouter();

  const currentUser = useQuery(api.users.getCurrentUser);
  const pet = useQuery(api.pets.getPetById, { id });
  const owner = useQuery(
    api.users.getUserById,
    pet?.ownerId ? { id: pet.ownerId } : "skip",
  );
  const application = useQuery(
    api.applications.getApplicationByPetAndApplicant,
    currentUser?._id && pet?._id ? { petId: pet._id } : "skip",
  );

  // undefined = ainda carregando; null = o pet não existe mais.
  // currentUser null = visitante sem login (a página é pública)
  if (pet === undefined || currentUser === undefined) {
    return <LoadingSpinner />;
  }

  if (!pet) {
    return (
      <div className={pageClass}>
        <div className={`${wrapClass} flex flex-col items-start gap-4 pt-16`}>
          <h1 className="font-heading text-[40px] leading-tight font-bold">
            Pet indisponível
          </h1>
          <p className="text-lg">Este pet foi removido do site pelo doador.</p>
          <Link href="/dashboard/discover" className={`${buttonClass} mt-2`}>
            Ver outros pets
          </Link>
        </div>
      </div>
    );
  }

  // quem abriu o link direto (WhatsApp, Google) não tem para onde voltar
  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push("/dashboard/discover");
  };

  const isOwner = !!currentUser && pet.ownerId === currentUser._id;
  const article = pet.gender === "Fêmea" ? "a" : "o";
  const status = petStatus(pet);
  const hasFee = pet.adoptionFee !== undefined && pet.adoptionFee !== null;

  return (
    <div className={pageClass}>
      <div className={wrapClass}>
        <button
          type="button"
          onClick={goBack}
          className={`${linkClass} mb-4 gap-1.5`}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar
        </button>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-16">
          <PetGallery key={pet._id} images={pet.images} name={pet.name} />

          <div className="flex min-w-0 flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.05] font-bold tracking-[-0.02em] break-words">
                {/* espaço fixo: o artigo não fica sozinho no fim da linha */}
                Oi, eu sou {article}
                {"\u00a0"}
                {displayName(pet.name)}!
              </h1>
              <p className={`font-semibold ${status.className}`}>
                {status.text}
              </p>
            </div>
            <p className="leading-relaxed break-words whitespace-pre-line">
              {pet.description}
            </p>
            <Facts
              items={[
                ["Raça", pet.breed],
                ["Idade", `${pet.age} ${pet.age === 1 ? "ano" : "anos"}`],
                ["Sexo", pet.gender],
                ["Porte", pet.size],
                ["Cidade", pet.location],
                ...(hasFee
                  ? [
                      [
                        "Taxa de adoção",
                        pet.adoptionFee > 0
                          ? formatBRL(pet.adoptionFee)
                          : "Sem taxa",
                      ],
                    ]
                  : []),
              ]}
            />
            <PetActions
              pet={pet}
              article={article}
              currentUser={currentUser}
              application={application}
            />
          </div>
        </div>

        <div className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-16">
          <section className="flex min-w-0 flex-col gap-5">
            <h2 className={sectionTitleClass}>Convivência e cuidados</h2>
            <Facts
              items={[
                ["Nível de atividade", pet.activityLevel],
                ["Sociável com crianças", yesNo(pet.goodWithKids)],
                ["Sociável com animais", yesNo(pet.goodWithPets)],
                [`Adestrad${article}`, yesNo(pet.isHouseTrained)],
                [`Castrad${article}`, yesNo(pet.isCastrado)],
              ]}
            />
          </section>

          <div className="flex min-w-0 flex-col gap-12">
            {pet.medicalInfo && (
              <section className="flex flex-col gap-3">
                <h2 className={sectionTitleClass}>Saúde</h2>
                <p className="text-[17px] leading-relaxed break-words whitespace-pre-line">
                  {pet.medicalInfo}
                </p>
              </section>
            )}

            {/* o contato não é mostrado: quando aprova uma solicitação, é o
                doador quem entra em contato */}
            {owner && !isOwner && (
              <section className="flex flex-col gap-4">
                <h2 className={sectionTitleClass}>Quem está doando</h2>
                <div className="flex items-center gap-4">
                  <Avatar className="size-14">
                    <AvatarImage src={owner.profileImage} alt="" />
                    <AvatarFallback className="bg-primary-200">
                      <User className="size-6" aria-hidden="true" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold break-words">
                      {owner.name}
                    </p>
                    <p className="text-ink-600">{owner.location}</p>
                  </div>
                </div>
                {owner.bio && (
                  <p className="text-[17px] leading-relaxed break-words">
                    {owner.bio}
                  </p>
                )}
                <Link
                  href={`/dashboard/users/${owner._id}`}
                  className={`${linkClass} self-start`}
                >
                  Ver perfil
                </Link>
              </section>
            )}
          </div>
        </div>

        <OtherPets petId={pet._id} isSignedIn={!!currentUser} />
      </div>
    </div>
  );
}

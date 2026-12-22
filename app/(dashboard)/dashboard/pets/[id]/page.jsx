"use client";

import LoadingSpinner from "@/components/loading-spinner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import ApplicationStatusBadge from "@/components/application-status-badge";
import PetStatusBadge from "@/components/pet-status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import {
  Activity,
  ArrowLeft,
  Calendar,
  Home,
  MapPin,
  PawPrint,
  Stethoscope,
  User,
  Users,
  Weight,
  ShieldPlus,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { signInHref } from "@/lib/public-routes";

export default function Pet() {
  const { id } = useParams();
  const router = useRouter();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [imageError, setImageError] = useState(false);

  const currentUser = useQuery(api.users.getCurrentUser);
  const pet = useQuery(api.pets.getPetById, { id: id });
  const owner = useQuery(
    api.users.getUserById,
    pet?.ownerId ? { id: pet.ownerId } : "skip",
  );
  const application = useQuery(
    api.applications.getApplicationByPetAndApplicant,
    currentUser?._id && pet?._id
      ? {
          petId: pet._id,
        }
      : "skip",
  );

  // undefined = ainda carregando; null = o pet não existe mais.
  // currentUser null = visitante sem login (a página é pública)
  if (pet === undefined || currentUser === undefined) {
    return <LoadingSpinner />;
  }

  if (!pet) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <Card>
          <CardHeader>
            <CardTitle>Pet indisponível</CardTitle>
            <CardDescription>
              Este pet foi removido do site pelo doador.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/dashboard/discover">Ver outros pets</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isOwner = !!currentUser && pet.ownerId === currentUser._id;
  const adoptHref = `/dashboard/pets/${pet._id}/adopt`;

  const getActionButton = () => {
    if (isOwner) {
      return (
        <Link href={`/dashboard/pets/${pet._id}/edit`}>
          <Button className="w-full">Editar detalhes do pet</Button>
        </Link>
      );
    }

    const applicationLink = (text) => (
      <Link href={`/dashboard/applications/${application._id}`}>
        <Button className="w-full">{text}</Button>
      </Link>
    );
    const disabled = (text, variant = "secondary") => (
      <Button className="w-full" variant={variant} disabled>
        {text}
      </Button>
    );

    switch (application?.status) {
      case "pendente":
        return disabled("Aguardando resposta");
      case "aprovada":
        return applicationLink("Solicitação aprovada: ver detalhes");
      case "concluida":
        return applicationLink("Adoção concluída: ver detalhes");
      case "rejeitada":
        return disabled("Solicitação rejeitada", "destructive");
    }

    // sem solicitação, ou a última foi cancelada/encerrada
    if (pet.adoptionState === "adotado")
      return disabled("Este pet já foi adotado");
    if (pet.adoptionState === "em_processo")
      return disabled("Em processo de adoção");
    if (!pet.isAvailable) return disabled("Indisponível para adoção");
    // visitante: entra (ou cria a conta) e volta direto para o formulário
    if (!currentUser) {
      return (
        <div className="w-full space-y-2 text-center">
          <Link href={signInHref(adoptHref)}>
            <Button className="w-full">Entrar para adotar</Button>
          </Link>
          <p className="text-sm text-gray-500">
            Para enviar a solicitação, você precisa de uma conta.
          </p>
        </div>
      );
    }
    return (
      <Link href={adoptHref}>
        <Button className="w-full">Começar adoção</Button>
      </Link>
    );
  };

  return (
    <div className="p-6 text-sm xl:text-base">
      <div className="mb-2">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="mr-2 size-4" />
          Voltar
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        {/* imagens */}
        <div className="lg:col-span-2">
          <Card>
            <CardContent>
              <div className="relative aspect-video overflow-hidden rounded-lg bg-gray-100">
                {pet.images && pet.images.length > 0 && !imageError ? (
                  <Image
                    src={pet.images[selectedImageIndex]}
                    alt={pet.name}
                    fill
                    // height={500}
                    // width={500}
                    className="h-auto w-full rounded-lg object-contain"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <div className="flex size-full items-center justify-center">
                    <PawPrint className="size-24 text-gray-300" />
                  </div>
                )}

                <div className="absolute top-4 right-4">
                  <PetStatusBadge pet={pet} />
                </div>
              </div>

              {/* thumbnails */}
              {pet.images && pet.images.length > 1 && (
                <div className="flex space-x-2 overflow-x-auto p-4">
                  {pet.images.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImageIndex(index)}
                      className={`size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 ${selectedImageIndex === index ? "border-orange-500" : "border-gray-200"} `}
                    >
                      <Image
                        src={image}
                        alt={`${pet.name} ${index + 1}`}
                        width={64}
                        height={64}
                        className="size-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="mt-6 space-y-6">
            {/* Owner info */}
            {owner && !isOwner && (
              <Card>
                <CardHeader>
                  <CardTitle>Protetor</CardTitle>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <Avatar className="size-12">
                      <AvatarImage src={owner.profileImage} />
                      <AvatarFallback>
                        <User className="size-6" />
                      </AvatarFallback>
                    </Avatar>

                    <div>
                      <p className="font-medium">{owner.name}</p>
                      <p className="text-sm">{owner.location}</p>
                    </div>
                  </div>

                  {owner.bio && (
                    <p className="text-sm text-gray-700">{owner.bio}</p>
                  )}

                  {/* o contato do protetor não é mostrado: quando ele aprova
                      uma solicitação, é ele quem entra em contato */}
                  <div className="flex w-full items-center justify-center">
                    <Link href={`/dashboard/users/${owner._id}`}>
                      <Button variant="outline" className="mb-4">
                        Ver perfil
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* status da solicitação */}
            {application && (
              <Card>
                <CardHeader>
                  <CardTitle>Status da solicitação</CardTitle>
                </CardHeader>

                <CardContent className="space-y-3">
                  <ApplicationStatusBadge status={application.status} />
                  <p className="text-sm text-gray-600">
                    Enviada em{" "}
                    {new Date(application.createdAt).toLocaleDateString()}
                  </p>
                  <Button variant="outline" asChild>
                    <Link href={`/dashboard/applications/${application._id}`}>
                      Ver solicitação
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* detalhes do pet */}
        <Card className="lg:col-span-2">
          <CardHeader className="capitalize">
            <CardTitle className="text-2xl">{pet.name}</CardTitle>
            <CardDescription className="text-lg">
              {pet.breed} &middot; {pet.type}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* informações básicas */}
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="flex items-center space-x-2">
                <Calendar className="size-4 text-gray-500" />
                <div>
                  <p className="text-sm text-gray-500">Idade</p>
                  <p className="font-medium">
                    {pet.age} {pet.age === 1 ? "ano" : "anos"}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Weight className="size-4 text-gray-500" />
                <div>
                  <p className="text-sm text-gray-500">Tamanho</p>
                  <p className="font-medium capitalize">{pet.size}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <User className="size-4 text-gray-500" />
                <div>
                  <p className="text-sm text-gray-500">Gênero</p>
                  <p className="font-medium capitalize">{pet.gender}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <MapPin className="size-4 text-gray-500" />
                <div>
                  <p className="text-sm text-gray-500">Localização</p>
                  <p className="font-medium capitalize">{pet.location}</p>
                </div>
              </div>
            </div>

            <Separator />

            {/* características */}
            <div>
              <h3 className="mb-4 font-semibold">Características</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="flex items-center space-x-3">
                  <div className="rounded bg-orange-100 p-2">
                    <Activity className="size-5 text-orange-500" />
                  </div>

                  <div>
                    <p className="font-medium">Nível de atividade</p>
                    <p className="text-sm text-gray-600 capitalize">
                      {pet.activityLevel}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="rounded bg-blue-100 p-2">
                    <Users className="size-5 text-blue-500" />
                  </div>

                  <div>
                    <p className="font-medium">Sociável com crianças</p>
                    <p className="text-sm text-gray-600 capitalize">
                      {pet.goodWithKids ? "Sim" : "Não"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="rounded bg-pink-100 p-2">
                    <PawPrint className="size-5 text-pink-500" />
                  </div>

                  <div>
                    <p className="font-medium">Sociável com animais</p>
                    <p className="text-sm text-gray-600 capitalize">
                      {pet.goodWithPets ? "Sim" : "Não"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="rounded bg-green-100 p-2">
                    <Home className="size-5 text-green-500" />
                  </div>

                  <div>
                    <p className="font-medium">Adestrado</p>
                    <p className="text-sm text-gray-600 capitalize">
                      {pet.isHouseTrained ? "Sim" : "Não"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="rounded bg-yellow-100 p-2">
                    <ShieldPlus className="size-5 text-yellow-500" />
                  </div>

                  <div>
                    <p className="font-medium">Castrado</p>
                    <p className="text-sm text-gray-600 capitalize">
                      {pet.isCastrado ? "Sim" : "Não"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            {/* descrição */}
            <div>
              <h3 className="mb-3 font-semibold">História de {pet.name}</h3>
              <p className="leading-relaxed text-gray-700">{pet.description}</p>
            </div>

            {/* informações médicas */}
            {pet.medicalInfo && (
              <>
                <Separator />
                <div>
                  <h3 className="mb-3 flex items-center font-semibold">
                    <Stethoscope className="mr-2 size-5 text-red-500" />
                    Informações médicas
                  </h3>
                  <p className="leading-relazed text-gray-700">
                    {pet.medicalInfo}
                  </p>
                </div>
              </>
            )}

            {/* taxa de adoção */}
            {pet.adoptionFee !== undefined && pet.adoptionFee !== null && (
              <>
                <Separator />
                <div>
                  <h3 className="mb-3 font-semibold">Taxa de adoção</h3>
                  <p className="text-2xl font-bold text-orange-500">
                    {new Intl.NumberFormat("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    }).format(pet.adoptionFee)}
                  </p>
                </div>
              </>
            )}
            <div className="flex w-full items-center justify-center">
              {getActionButton()}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

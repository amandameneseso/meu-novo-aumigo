"use client";

import { useQuery } from "convex/react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, User, Mail, Phone, MapPin, PawPrint } from "lucide-react";
import LoadingSpinner from "@/components/loading-spinner";
import ApplicationStatusBadge from "@/components/application-status-badge";
import ApplicationStatusPanel from "@/components/application-status-panel";

export default function ApplicationDetailsPage() {
  const { id } = useParams();
  const router = useRouter();

  const currentUser = useQuery(api.users.getCurrentUser);
  const application = useQuery(api.applications.getApplicationById, { id: id });
  const pet = useQuery(
    api.pets.getPetById,
    application?.petId ? { id: application.petId } : "skip",
  );
  // A outra pessoa da solicitação: o doador vê o adotante e o adotante vê o
  // doador (só o perfil público; o contato vem de getApplicantContact).
  const otherPersonId =
    application && currentUser
      ? application.ownerId === currentUser._id
        ? application.applicantId
        : application.ownerId
      : null;
  const person = useQuery(
    api.users.getUserById,
    otherPersonId ? { id: otherPersonId } : "skip",
  );
  // null quando não é o doador ou a solicitação não está aprovada
  const applicantContact = useQuery(
    api.applications.getApplicantContact,
    application ? { id: application._id } : "skip",
  );
  // undefined = ainda carregando; null = não existe (ou não é sua)
  if (
    currentUser === undefined ||
    application === undefined ||
    (application && (pet === undefined || person === undefined))
  ) {
    return <LoadingSpinner />;
  }

  if (!currentUser || !application || !pet || !person) {
    const message = !application
      ? "Esta solicitação não existe mais ou você não tem acesso a ela."
      : !pet
        ? "O pet desta solicitação foi removido do site."
        : "O usuário desta solicitação não existe mais.";
    return (
      <div className="mx-auto max-w-xl p-6">
        <Card>
          <CardHeader>
            <CardTitle>Solicitação indisponível</CardTitle>
            <CardDescription>{message}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/dashboard/notifications">
                <ArrowLeft className="mr-2 size-4" />
                Voltar às notificações
              </Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard/applications">
                Ver minhas solicitações
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isOwner = application.ownerId === currentUser._id;

  const experienceLabels = {
    "first-time": "Iniciante",
    some: "Pouca experiência",
    experienced: "Experiente",
    professional: "Profissional (veterinário, treinador, etc.)",
  };

  const livingSpaceLabels = {
    apartment: "Apartamento",
    "house-no-yard": "Casa sem quintal",
    "house-small-yard": "Casa com quintal pequeno",
    "house-large-yard": "Casa com quintal grande",
    farm: "Propriedade rural",
  };

  const otherPetsLabels = {
    none: "Nenhum outro animal",
    dogs: "Cachorro(s)",
    cats: "Gato(s)",
    both: "Cachorro(s) e gato(s)",
    other: "Outros animais",
  };

  return (
    <div className="mx-auto max-w-6xl p-6">
      <div className="mb-8">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="mr-2 size-4" />
          Voltar
        </Button>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="mb-2 text-3xl font-bold text-gray-900">
              Solicitação de adoção
            </h1>
            <p>Solicitação para o(a) {pet.name}</p>
          </div>

          <ApplicationStatusBadge status={application.status} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Informações do pet</CardTitle>
            </CardHeader>

            <CardContent>
              <Link
                href={`/dashboard/pets/${pet._id}`}
                className="flex items-center space-x-4"
              >
                <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
                  {pet.images?.[0] ? (
                    <Image
                      src={pet.images[0]}
                      alt={pet.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    <PawPrint className="size-8 text-gray-400" />
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-semibold">{pet.name}</h3>
                  <p>
                    {pet.breed} &middot; {pet.type}
                  </p>
                  <p className="text-sm text-gray-500">
                    {pet.age} ano(s) &middot; {pet.location}
                  </p>
                </div>
              </Link>
            </CardContent>
          </Card>

          {/* Application data */}
          <Card>
            <CardHeader>
              <CardTitle>Detalhes da solicitação</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="mb-2 font-medium text-gray-900">
                  Experiência com pets
                </h4>
                <p className="text-gray-700">
                  {experienceLabels[application.applicationData.experience]}
                </p>
              </div>

              <Separator />

              <div>
                <h4 className="mb-2 font-medium text-gray-900">
                  Espaço habitacional
                </h4>
                <p className="text-gray-700">
                  {livingSpaceLabels[application.applicationData.livingSpace]}
                </p>
              </div>

              <Separator />

              <div>
                <h4 className="mb-2 font-medium text-gray-900">
                  Outros bichinhos na casa
                </h4>
                <p className="text-gray-700">
                  {otherPetsLabels[application.applicationData.otherPets]}
                </p>
              </div>

              <Separator />

              <div>
                <h4 className="mb-2 font-medium text-gray-900">
                  Motivo da adoção
                </h4>
                <p className="text-gray-700">
                  {application.applicationData.reason}
                </p>
              </div>

              {application.applicationData.references && (
                <>
                  <Separator />

                  <div>
                    <h4 className="mb-2 font-medium text-gray-900">
                      Referências
                    </h4>
                    <p className="text-gray-700">
                      {application.applicationData.references}
                    </p>
                  </div>
                </>
              )}

              {application.applicationData.additionalInfo && (
                <>
                  <Separator />

                  <div>
                    <h4 className="mb-2 font-medium text-gray-900">
                      Informações adicionais
                    </h4>
                    <p className="text-gray-700">
                      {application.applicationData.additionalInfo}
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Applicant info */}
          <Card>
            <CardHeader>
              <CardTitle>
                {!isOwner
                  ? "Doador"
                  : applicantContact
                    ? "Dados do adotante"
                    : "Informações do solicitante"}
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex items-center space-x-3">
                <Avatar className="size-12">
                  <AvatarImage
                    src={person.profileImage}
                    className="object-cover"
                  />
                  <AvatarFallback>
                    <User className="size-6" />
                  </AvatarFallback>
                </Avatar>

                <div>
                  <p className="font-medium">{person.name}</p>
                  <p className="text-sm">{person.location}</p>
                </div>
              </div>

              {person.bio && (
                <p className="text-sm text-gray-700">{person.bio}</p>
              )}

              <div className="space-y-2 text-gray-600">
                {/* contato: só para o doador, depois de aprovar */}
                {applicantContact ? (
                  <>
                    <p className="text-sm font-medium text-green-700">
                      Entre em contato com o adotante:
                    </p>
                    <div className="flex items-center space-x-2 text-sm">
                      <Mail className="size-4" />
                      <span>{applicantContact.email}</span>
                    </div>
                    {applicantContact.phone && (
                      <div className="flex items-center space-x-2 text-sm">
                        <Phone className="size-4" />
                        <span>{applicantContact.phone}</span>
                      </div>
                    )}
                  </>
                ) : (
                  isOwner &&
                  application.status === "pendente" && (
                    <p className="text-sm">
                      O e-mail e o telefone aparecem aqui depois que você
                      aprovar a solicitação.
                    </p>
                  )
                )}

                {person.location && (
                  <div className="flex items-center space-x-2 text-sm">
                    <MapPin className="size-4" />
                    <span>{person.location}</span>
                  </div>
                )}
              </div>

              <Link href={`/dashboard/users/${person._id}`}>
                <Button variant="outline" className="w-full">
                  Ver perfil
                </Button>
              </Link>
            </CardContent>
          </Card>

          <ApplicationStatusPanel
            application={application}
            pet={pet}
            isOwner={isOwner}
          />
        </div>
      </div>
    </div>
  );
}

"use client";

import { useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  User,
  MapPin,
  Phone,
  Mail,
  PawPrint,
  PlusCircle,
  Settings,
  Calendar,
  House,
} from "lucide-react";
import Link from "next/link";
import PetCard from "@/components/pet-card";
import ApplicationStatusBadge from "@/components/application-status-badge";
import LoadingSpinner from "@/components/loading-spinner";

// Quantas solicitações o perfil mostra antes do "Ver todas".
const PREVIEW_COUNT = 3;

const petCount = (n) => (n === 1 ? "1 pet" : `${n} pets`);

export default function ProfilePage() {
  const { user } = useUser();

  const currentUser = useQuery(api.users.getCurrentUser);
  const userPets = useQuery(
    api.pets.getPetsByOwner,
    currentUser ? { ownerId: currentUser._id } : "skip",
  );
  const applications = useQuery(
    api.applications.getApplicationsByApplicant,
    currentUser ? {} : "skip",
  );
  const receivedApplications = useQuery(
    api.applications.getApplicationsByOwner,
    currentUser ? {} : "skip",
  );

  if (!currentUser) {
    return <LoadingSpinner />;
  }

  // adotados ficam numa seção separada, fora de "Meus pets"
  const activePets = userPets?.filter((pet) => pet.adoptionState !== "adotado");
  const adoptedPets = userPets?.filter(
    (pet) => pet.adoptionState === "adotado",
  );

  return (
    <div className="p-6">
      {/* header */}
      <Card className="mb-8">
        <CardContent className="p-8">
          <div className="flex flex-col items-start space-y-4 md:flex-row md:items-center md:space-y-0 md:space-x-6">
            <Avatar className="size-24">
              <AvatarImage src={user?.imageUrl} className="object-cover" />
              <AvatarFallback className="text-2xl">
                <User className="size-12" />
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                <div>
                  <h1 className="mb-2 text-3xl font-bold text-gray-900">
                    {currentUser.name}
                  </h1>

                  <div className="space-y-1 text-gray-600">
                    {currentUser.location && (
                      <div className="flex items-center space-x-2">
                        <MapPin className="size-4" />
                        <span>{currentUser.location}</span>
                      </div>
                    )}

                    <div className="flex items-center space-x-2">
                      <Mail className="size-4" />
                      <span>{user?.emailAddresses[0]?.emailAddress}</span>
                    </div>

                    {currentUser.phone && (
                      <div className="flex items-center space-x-2">
                        <Phone className="size-4" />
                        <span>{currentUser.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex space-x-3 md:mt-0">
                  <Link href="/dashboard/settings">
                    <Button variant="outline">
                      <Settings className="mr-2 size-4" />
                      Editar perfil
                    </Button>
                  </Link>

                  <Link href="/dashboard/add-pet">
                    <Button>
                      <PlusCircle className="mr-2 size-4" />
                      Doar pet
                    </Button>
                  </Link>
                </div>
              </div>

              {currentUser.bio && (
                <p className="mt-4 leading-relaxed">{currentUser.bio}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* conteúdo */}
      <div className="space-y-8">
        {/* Meus pets */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center">
                <PawPrint className="mr-2 size-5" />
                Meus pets
              </div>

              <Badge variant="secondary">
                {petCount(activePets?.length ?? 0)}
              </Badge>
            </CardTitle>

            <CardDescription>
              Pets que você adicionou para doação
            </CardDescription>
          </CardHeader>

          <CardContent>
            {activePets && activePets.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                {activePets.map((pet) => (
                  <PetCard
                    key={pet._id}
                    pet={pet}
                    currentUserId={currentUser._id}
                  />
                ))}
              </div>
            ) : (
              <div className="py-12 text-center">
                <PawPrint className="mx-auto mb-4 size-12 text-gray-400" />
                <h3 className="mb-2 text-lg font-semibold text-gray-900">
                  Nenhum pet cadastrado
                </h3>
                <p className="mb-4">
                  Comece adicionando um animal de estimação que precise de um
                  lar amoroso.
                </p>
                <Link href="/dashboard/add-pet">
                  <Button>
                    <PlusCircle className="mr-2 size-4" />
                    Adicionar seu primeiro pet
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pets adotados */}
        {adoptedPets && adoptedPets.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <House className="mr-2 size-5" />
                  Pets adotados
                </div>
                <Badge variant="secondary">
                  {petCount(adoptedPets.length)}
                </Badge>
              </CardTitle>
              <CardDescription>
                Pets seus que já encontraram um lar
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                {adoptedPets.map((pet) => (
                  <PetCard
                    key={pet._id}
                    pet={pet}
                    currentUserId={currentUser._id}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Solicitações */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Minhas solicitações</CardTitle>
              <CardDescription>Solicitações que você enviou</CardDescription>
            </CardHeader>

            <CardContent>
              {applications && applications.length > 0 ? (
                <div className="space-y-4">
                  {applications.slice(0, PREVIEW_COUNT).map((application) => (
                    <div
                      key={application._id}
                      className="rounded-lg border p-4"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="font-medium">
                          {application.pet?.name ?? "Pet removido"}
                        </h4>
                        <ApplicationStatusBadge status={application.status} />
                      </div>

                      <p className="mb-2 text-sm text-gray-600">
                        Enviada em{" "}
                        {new Date(application.createdAt).toLocaleDateString()}
                      </p>

                      <Link href={`/dashboard/applications/${application._id}`}>
                        <Button size="sm" variant="outline">
                          Ver solicitação
                        </Button>
                      </Link>
                    </div>
                  ))}
                  {applications.length > PREVIEW_COUNT && (
                    <Button variant="ghost" className="w-full" asChild>
                      <Link href="/dashboard/applications">
                        Ver todas ({applications.length})
                      </Link>
                    </Button>
                  )}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <Calendar className="mx-auto mb-2 size-8 text-gray-400" />
                  <p className="text-gray-600">Nenhuma solicitação enviada</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Solicitações recebidas */}
          <Card>
            <CardHeader>
              <CardTitle>Solicitações recebidas</CardTitle>
              <CardDescription>
                Solicitações que você recebeu para seus pets
              </CardDescription>
            </CardHeader>

            <CardContent>
              {receivedApplications && receivedApplications.length > 0 ? (
                <div className="space-y-4">
                  {receivedApplications
                    .slice(0, PREVIEW_COUNT)
                    .map((application) => (
                      <div
                        key={application._id}
                        className="rounded-lg border p-4"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <h4 className="font-medium">
                            {application.pet?.name ?? "Pet removido"}
                          </h4>
                          <ApplicationStatusBadge status={application.status} />
                        </div>

                        <p className="mb-2 text-sm text-gray-600">
                          Recebida em{" "}
                          {new Date(application.createdAt).toLocaleDateString()}
                        </p>

                        <Link
                          href={`/dashboard/applications/${application._id}`}
                        >
                          <Button size="sm" variant="outline">
                            Ver solicitação
                          </Button>
                        </Link>
                      </div>
                    ))}
                  {receivedApplications.length > PREVIEW_COUNT && (
                    <Button variant="ghost" className="w-full" asChild>
                      <Link href="/dashboard/applications?tab=received">
                        Ver todas ({receivedApplications.length})
                      </Link>
                    </Button>
                  )}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <Calendar className="mx-auto mb-2 size-8 text-gray-400" />
                  <p className="text-gray-600">Nenhuma solicitação recebida</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import PetStatusBadge from "./pet-status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { PawPrint, MapPin, Calendar, Weight, User } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import Link from "next/link";
import Image from "next/image";

export default function PetCard({ pet, currentUserId }) {
  const [imageError, setImageError] = useState(false);

  const owner = useQuery(
    api.users.getUserById,
    pet.ownerId ? { id: pet.ownerId } : "skip",
  );
  const application = useQuery(
    api.applications.getApplicationByPetAndApplicant,
    // o solicitante é sempre o usuário logado (definido no servidor)
    currentUserId && pet._id ? { petId: pet._id } : "skip",
  );

  const petHref = `/dashboard/pets/${pet._id}`;
  const applicationHref = application
    ? `/dashboard/applications/${application._id}`
    : petHref;

  const getButtonContent = () => {
    // dono do pet
    if (pet.ownerId === currentUserId) {
      return { text: "Ver detalhes", variant: "outline", href: petHref };
    }

    switch (application?.status) {
      case "pendente":
        return {
          text: "Aguardando resposta",
          variant: "secondary",
          disabled: true,
        };
      case "aprovada":
        return {
          text: "Solicitação aprovada",
          variant: "default",
          href: applicationHref,
        };
      case "concluida":
        return {
          text: "Adoção concluída",
          variant: "default",
          href: applicationHref,
        };
      case "rejeitada":
        return { text: "Rejeitada", variant: "destructive", disabled: true };
      default:
        // sem solicitação, ou a última foi cancelada/encerrada
        return pet.isAvailable
          ? { text: "Quero adotar", variant: "default", href: petHref }
          : { text: "Ver detalhes", variant: "outline", href: petHref };
    }
  };

  const buttonProps = getButtonContent();

  return (
    <Card className="overflow-hidden p-0 transition-shadow duration-300 hover:shadow-lg">
      {/* foto e informações levam aos detalhes; o botão fica fora do link */}
      <Link
        href={`/dashboard/pets/${pet._id}`}
        className="block"
        aria-label={`Ver detalhes de ${pet.name}`}
      >
        <div className="relative">
          <div className="relative aspect-square bg-gray-100">
            {pet.images && pet.images.length > 0 && !imageError ? (
              <Image
                src={pet.images[0]}
                alt={pet.name}
                fill
                className="object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <PawPrint className="size-16 text-gray-300" />
              </div>
            )}

            <div className="absolute top-3 right-3">
              <PetStatusBadge pet={pet} />
            </div>
          </div>
        </div>

        <CardContent className="pt-6">
          <div className="space-y-3">
            {/* informações */}
            <div>
              <h3 className="mt-[-10px] text-lg font-semibold">{pet.name}</h3>
              <p className="text-sm capitalize">
                {pet.breed} &middot; {pet.type}
              </p>
            </div>

            {/* Stats */}
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <div className="flex items-center space-x-1">
                <Calendar className="size-4" />
                <span>
                  {pet.age} {pet.age === 1 ? "ano" : "anos"}
                </span>
              </div>

              <div className="flex items-center space-x-1">
                <Weight className="size-4" />
                <span className="capitalize">{pet.size}</span>
              </div>
            </div>

            {/* localização */}
            <div className="flex items-center space-x-1 text-sm text-gray-600">
              <MapPin className="size-4" />
              <span className="capitalize">{pet.location}</span>
            </div>

            {/* informações do dono */}
            {owner && (
              <div className="flex items-center space-x-2">
                <Avatar className="size-6">
                  <AvatarImage src={owner.profileImage} />
                  <AvatarFallback>
                    <User className="size-3" />
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm text-gray-600">{owner.name}</span>
              </div>
            )}

            {/* descrição */}
            <p className="line-clamp-3 text-sm">{pet.description}</p>
          </div>
        </CardContent>
      </Link>

      {/* -mt-3 compensa o gap do Card, mantendo o espaçamento de antes */}
      <CardContent className="-mt-3">
        {/* botões */}
        <div className="pt-2 pb-4">
          {buttonProps.disabled ? (
            <Button className="w-full" variant={buttonProps.variant} disabled>
              {buttonProps.text}
            </Button>
          ) : (
            <Link href={buttonProps.href} className="block">
              <Button className="w-full" variant={buttonProps.variant}>
                {buttonProps.text}
              </Button>
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import { useQuery, useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, PawPrint } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import LoadingSpinner from "@/components/loading-spinner";
import PetForm from "@/components/pet-form";

export default function AddPetPage() {
  const router = useRouter();
  const currentUser = useQuery(api.users.getCurrentUser);
  const createPet = useMutation(api.pets.createPet);

  const handleSubmit = async (data) => {
    await createPet(data);
    toast.success("Animal de estimação adicionado com sucesso!");
    router.push("/dashboard/profile");
  };

  if (!currentUser) return <LoadingSpinner />;

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6">
      <div className="mb-8">
        <Link href="/dashboard/profile">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="mr-2 size-4" />
            Voltar ao perfil
          </Button>
        </Link>

        <div className="text-center">
          <PawPrint className="mx-auto mb-4 size-12 text-orange-500" />
          <h1 className="mb-2 text-3xl font-bold text-gray-900">
            Adicionar pet
          </h1>
          <p>Ajude um bichinho a encontrar um lar definitivo!</p>
        </div>
      </div>

      <PetForm
        onSubmit={handleSubmit}
        submitLabel="Adicionar pet"
        submittingLabel="Adicionando pet..."
        errorMessage="Não foi possível adicionar o animal de estimação. Tente novamente."
        cancelHref="/dashboard/profile"
      />
    </div>
  );
}

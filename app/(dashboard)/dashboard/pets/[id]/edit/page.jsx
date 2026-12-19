"use client";

import { useQuery, useMutation } from "convex/react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, PawPrint } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import LoadingSpinner from "@/components/loading-spinner";
import PetForm, { petToFormValues } from "@/components/pet-form";

export default function EditPetPage() {
  const { id } = useParams();
  const router = useRouter();

  const currentUser = useQuery(api.users.getCurrentUser);
  const pet = useQuery(api.pets.getPetById, { id: id });
  const updatePet = useMutation(api.pets.updatePet);
  const deletePet = useMutation(api.pets.deletePet);

  const handleSubmit = async (data) => {
    await updatePet({ id: pet._id, ...data });
    toast.success("Pet atualizado.");
    router.push(`/dashboard/pets/${pet._id}`);
  };

  const handleDelete = async () => {
    if (
      !confirm(
        "Tem certeza de que deseja excluir este pet? Esta ação não pode ser desfeita.",
      )
    ) {
      return;
    }

    try {
      await deletePet({ id: pet._id });
      toast.success("Pet deletado.");
      router.push("/dashboard/profile");
    } catch (error) {
      console.error("Erro ao deletar pet.", error);
      toast.error("Falha ao deletar o pet. Tente novamente.");
    }
  };

  if (!currentUser || !pet) return <LoadingSpinner />;

  if (pet.ownerId !== currentUser._id) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <h2 className="mb-2 text-xl font-semibold">Acesso negado.</h2>
            <p className="mb-4">Você só pode editar seus próprios pets.</p>

            <Link href="/dashboard/profile">
              <Button>Ir para o perfil</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6">
      <div className="mb-8">
        <Link href={`/dashboard/pets/${pet._id}`}>
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="mr-2 size-4" />
            Voltar ao perfil de {pet.name}
          </Button>
        </Link>

        <div className="text-center">
          <PawPrint className="mx-auto mb-4 size-12 text-orange-500" />
          <h1 className="mb-2 text-3xl font-bold text-gray-900">
            Atualizar informações de {pet.name}
          </h1>
          <p>Atualize as informações sobre seu pet</p>
        </div>
      </div>

      {/* key: o formulário nasce preenchido com os dados deste pet; atualizações
          posteriores do Convex não apagam o que está sendo digitado */}
      <PetForm
        key={pet._id}
        initialValues={petToFormValues(pet)}
        onSubmit={handleSubmit}
        submitLabel="Atualizar pet"
        submittingLabel="Atualizando pet..."
        errorMessage="Falha ao atualizar o pet. Tente novamente."
        cancelHref="/dashboard/profile"
        showAvailability
        onDelete={handleDelete}
      />
    </div>
  );
}

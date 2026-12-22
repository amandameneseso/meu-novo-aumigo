"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { UploadButton } from "@uploadthing/react";
import { Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import CityCombobox from "./city-combobox";
import { LIMITS } from "@/convex/lib/limits";
import { ConvexError } from "convex/values";

const EMPTY_PET = {
  name: "",
  type: "",
  breed: "",
  age: "",
  size: "",
  gender: "",
  description: "",
  images: [],
  activityLevel: "",
  goodWithKids: false,
  goodWithPets: false,
  isHouseTrained: false,
  isCastrado: false,
  medicalInfo: "",
  adoptionFee: "",
  location: "",
  isAvailable: true,
};

// Mesmo limite de convex/pets.js e app/api/uploadthing/core.js.
const MAX_IMAGES = 5;

const REQUIRED_FIELDS = [
  "name",
  "type",
  "breed",
  "age",
  "size",
  "gender",
  "description",
  "activityLevel",
  "location",
];

// Converte um pet do Convex para os valores do formulário.
export function petToFormValues(pet) {
  return {
    name: pet.name || "",
    type: pet.type || "",
    breed: pet.breed || "",
    age: pet.age?.toString() ?? "",
    size: pet.size || "",
    gender: pet.gender || "",
    description: pet.description || "",
    images: pet.images || [],
    activityLevel: pet.activityLevel || "",
    goodWithKids: pet.goodWithKids || false,
    goodWithPets: pet.goodWithPets || false,
    isHouseTrained: pet.isHouseTrained || false,
    isCastrado: pet.isCastrado || false,
    medicalInfo: pet.medicalInfo || "",
    adoptionFee: pet.adoptionFee?.toString() || "",
    location: pet.location || "",
    isAvailable: pet.isAvailable ?? true,
  };
}

/**
 * Formulário de pet usado para adicionar e para editar.
 *
 * - initialValues: valores iniciais (use petToFormValues(pet) na edição)
 * - onSubmit(dados): salva; recebe os campos já convertidos (idade e taxa como
 *   número). Se lançar erro, o formulário mostra a explicação do servidor
 *   (ConvexError: limite de envios, cidade fora da lista, texto longo) ou,
 *   para outros erros, errorMessage.
 * - showAvailability: mostra o campo "Disponível para adoção" (só na edição)
 * - onDelete: se informado, mostra o botão de excluir
 */
export default function PetForm({
  initialValues,
  onSubmit,
  submitLabel,
  submittingLabel,
  errorMessage,
  cancelHref,
  showAvailability = false,
  onDelete,
}) {
  const [petData, setPetData] = useState({ ...EMPTY_PET, ...initialValues });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const remainingImages = MAX_IMAGES - petData.images.length;

  const handleChange = (field, value) => {
    setPetData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (REQUIRED_FIELDS.some((field) => !petData[field])) {
      toast.error("Por favor, preencha todos os campos obrigatórios.");
      return;
    }
    if (petData.images.length === 0) {
      toast.error("Por favor, envie pelo menos uma imagem.");
      return;
    }

    const data = {
      name: petData.name,
      type: petData.type,
      breed: petData.breed,
      age: parseInt(petData.age),
      size: petData.size,
      gender: petData.gender,
      description: petData.description,
      images: petData.images,
      activityLevel: petData.activityLevel,
      goodWithKids: petData.goodWithKids,
      goodWithPets: petData.goodWithPets,
      isHouseTrained: petData.isHouseTrained,
      isCastrado: petData.isCastrado,
      medicalInfo: petData.medicalInfo,
      adoptionFee: petData.adoptionFee
        ? parseFloat(petData.adoptionFee)
        : undefined,
      location: petData.location,
    };
    if (showAvailability) data.isAvailable = petData.isAvailable;

    setIsSubmitting(true);
    try {
      await onSubmit(data);
    } catch (error) {
      console.error(errorMessage, error);
      toast.error(error instanceof ConvexError ? error.data : errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Informações</CardTitle>
        <CardDescription>
          Forneça informações detalhadas sobre o animal de estimação para ajudar
          os potenciais adotantes.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* informações básicas */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="name">Nome *</Label>
              <Input
                id="name"
                value={petData.name}
                onChange={(e) => handleChange("name", e.target.value)}
                maxLength={LIMITS.petName}
                placeholder="Digite o nome do pet"
              />
            </div>

            <div>
              <Label htmlFor="type">Tipo *</Label>
              <Select
                value={petData.type}
                onValueChange={(value) => handleChange("type", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione o tipo de pet" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="cachorro">Cachorro</SelectItem>
                  <SelectItem value="gato">Gato</SelectItem>
                  <SelectItem value="outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <Label htmlFor="breed">Raça *</Label>
              <Input
                id="breed"
                value={petData.breed}
                onChange={(e) => handleChange("breed", e.target.value)}
                maxLength={LIMITS.breed}
                placeholder="Digite a raça"
              />
            </div>

            <div>
              <Label htmlFor="age">Idade *</Label>
              <Input
                id="age"
                type="number"
                min="0"
                max="30"
                value={petData.age}
                onChange={(e) => handleChange("age", e.target.value)}
                placeholder="Idade em anos"
              />
            </div>

            <div>
              <Label htmlFor="gender">Gênero *</Label>
              <Select
                value={petData.gender}
                onValueChange={(value) => handleChange("gender", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione o gênero" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="Macho">Macho</SelectItem>
                  <SelectItem value="Fêmea">Fêmea</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="size">Tamanho *</Label>
              <Select
                value={petData.size}
                onValueChange={(value) => handleChange("size", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione o tamanho" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="Pequeno">Pequeno</SelectItem>
                  <SelectItem value="Médio">Médio</SelectItem>
                  <SelectItem value="Grande">Grande</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="activityLevel">Nível de atividade *</Label>
              <Select
                value={petData.activityLevel}
                onValueChange={(value) => handleChange("activityLevel", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione o nível de atividade" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="Baixo">
                    Baixo (animais calmos e relaxados)
                  </SelectItem>
                  <SelectItem value="Médio">
                    Médio (animais moderadamente ativos)
                  </SelectItem>
                  <SelectItem value="Alto">
                    Alto (animais de estimação muito ativos e enérgicos)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* localização */}
          <div>
            <Label htmlFor="location">Cidade *</Label>
            {/* só aceita cidades da lista do IBGE ("Teresina - PI") */}
            <CityCombobox
              id="location"
              value={petData.location}
              onChange={(city) => handleChange("location", city)}
            />
          </div>

          {/* descrição */}
          <div>
            <Label htmlFor="description">Descrição *</Label>
            <Textarea
              id="description"
              value={petData.description}
              onChange={(e) => handleChange("description", e.target.value)}
              maxLength={LIMITS.description}
              placeholder="Descreva a personalidade, os hábitos e quaisquer necessidades especiais do animal de estimação..."
              rows={4}
            />
          </div>

          {/* imagens */}
          <div>
            <Label>
              Imagens do animal de estimação * ({petData.images.length}/
              {MAX_IMAGES})
            </Label>
            <div className="mt-2">
              {remainingImages > 0 ? (
                <UploadButton
                  endpoint="petImages"
                  // envia só as que cabem no limite, antes do upload
                  onBeforeUploadBegin={(files) => {
                    if (files.length > remainingImages) {
                      toast.warning(
                        `Máximo de ${MAX_IMAGES} fotos por pet. Só as ${remainingImages} primeiras serão enviadas.`,
                      );
                    }
                    return files.slice(0, remainingImages);
                  }}
                  onClientUploadComplete={(res) => {
                    const urls = res.map((file) => file.ufsUrl);
                    setPetData((prev) => ({
                      ...prev,
                      images: [...prev.images, ...urls].slice(0, MAX_IMAGES),
                    }));
                    toast.success("Imagens carregadas com sucesso!");
                  }}
                  onUploadError={(error) => {
                    toast.error("Falha no upload:", {
                      description: error.message,
                    });
                  }}
                />
              ) : (
                <p className="text-sm text-gray-500">
                  Limite de {MAX_IMAGES} fotos atingido. Remova uma para enviar
                  outra.
                </p>
              )}

              {petData.images.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
                  {petData.images.map((url, index) => (
                    <div key={`${url}-${index}`} className="relative">
                      <Image
                        src={url}
                        alt={`Imagem ${index + 1}`}
                        width={200}
                        height={200}
                        className="h-40 w-64 rounded-lg object-cover"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute top-2 right-2"
                        aria-label={`Remover imagem ${index + 1}`}
                        onClick={() =>
                          handleChange(
                            "images",
                            petData.images.filter((_, i) => i !== index),
                          )
                        }
                      >
                        <X className="size-5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* disponibilidade (só na edição) */}
          {showAvailability && (
            <div>
              <Label className="text-base font-medium">Disponibilidade</Label>
              <div className="mt-3 flex items-start space-x-2">
                <Checkbox
                  id="isAvailable"
                  checked={petData.isAvailable}
                  onCheckedChange={(checked) =>
                    handleChange("isAvailable", checked)
                  }
                />
                <div className="grid gap-1">
                  <Label htmlFor="isAvailable">Disponível para adoção</Label>
                  <p className="text-sm text-gray-500">
                    Desmarque quando o pet já tiver sido adotado. Ele deixa de
                    aparecer nas buscas e não recebe novas solicitações.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* características */}
          <div>
            <Label className="text-base font-medium">Características</Label>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-4">
              {[
                ["goodWithKids", "Sociável com crianças"],
                ["goodWithPets", "Sociável com animais"],
                ["isHouseTrained", "Adestrado"],
                ["isCastrado", "Castrado"],
              ].map(([field, label]) => (
                <div key={field} className="flex items-center space-x-2">
                  <Checkbox
                    id={field}
                    checked={petData[field]}
                    onCheckedChange={(checked) => handleChange(field, checked)}
                  />
                  <Label htmlFor={field}>{label}</Label>
                </div>
              ))}
            </div>
          </div>

          {/* informações opcionais */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="adoptionFee">Taxa de adoção (opcional)</Label>
              <Input
                id="adoptionFee"
                type="number"
                min="0"
                step="0.01"
                value={petData.adoptionFee}
                onChange={(e) => handleChange("adoptionFee", e.target.value)}
                placeholder="Digite a taxa de adoção"
                className="w-full"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="medicalInfo">Informações médicas (opcional)</Label>
            <Textarea
              id="medicalInfo"
              value={petData.medicalInfo}
              onChange={(e) => handleChange("medicalInfo", e.target.value)}
              maxLength={LIMITS.medicalInfo}
              placeholder="Quaisquer condições médicas, vacinas ou necessidades especiais de cuidados..."
              rows={3}
            />
          </div>

          {/* botões */}
          <div
            className={`mt-6 flex ${onDelete ? "justify-between" : "justify-end"}`}
          >
            {onDelete && (
              <Button type="button" onClick={onDelete}>
                <X className="mr-2 size-4" />
                Deletar pet
              </Button>
            )}

            <div className="flex gap-4">
              {/* Link (e não botão) para não enviar o formulário */}
              <Button variant="outline" asChild>
                <Link href={cancelHref}>Cancelar</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <div className="mr-2 size-4 animate-spin rounded-full border-b-2 border-white"></div>
                    {submittingLabel}
                  </>
                ) : (
                  <>
                    <Save className="mr-2 size-4" />
                    {submitLabel}
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

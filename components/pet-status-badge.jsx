import { Badge } from "./ui/badge";

// Situação do pet para quem vê: o processo de adoção tem prioridade sobre a
// disponibilidade escolhida pelo doador.
export function getPetStatus(pet) {
  if (pet.adoptionState === "adotado") {
    return {
      label: "Adotado",
      className: "border-white/60 bg-emerald-600 text-white",
    };
  }
  if (pet.adoptionState === "em_processo") {
    return {
      label: "Em processo de adoção",
      className: "border-white/60 bg-amber-500 text-white",
    };
  }
  return pet.isAvailable
    ? {
        label: "Disponível",
        className: "bg-secondary-500 border-white/60 text-white",
      }
    : {
        label: "Indisponível",
        className: "bg-primary-500 border-white/60 text-white",
      };
}

export default function PetStatusBadge({ pet, className = "" }) {
  const status = getPetStatus(pet);
  return (
    <Badge className={`${status.className} ${className}`}>{status.label}</Badge>
  );
}

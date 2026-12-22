import { Ban, Check, Clock, House, Undo2, X } from "lucide-react";
import { Badge } from "./ui/badge";

// Rótulo, cor e ícone de cada status de solicitação (convex/lib/validators.js).
export const APPLICATION_STATUS = {
  pendente: {
    label: "Pendente",
    className: "bg-yellow-100 text-yellow-800 border-yellow-200",
    Icon: Clock,
    iconClassName: "text-yellow-500",
  },
  aprovada: {
    label: "Aprovada",
    className: "bg-green-100 text-green-800 border-green-200",
    Icon: Check,
    iconClassName: "text-green-500",
  },
  concluida: {
    label: "Adoção concluída",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
    Icon: House,
    iconClassName: "text-emerald-600",
  },
  rejeitada: {
    label: "Rejeitada",
    className: "bg-red-100 text-red-800 border-red-200",
    Icon: X,
    iconClassName: "text-red-500",
  },
  cancelada: {
    label: "Cancelada",
    className: "bg-gray-100 text-gray-700 border-gray-200",
    Icon: Undo2,
    iconClassName: "text-gray-500",
  },
  encerrada: {
    label: "Encerrada",
    className: "bg-gray-100 text-gray-700 border-gray-200",
    Icon: Ban,
    iconClassName: "text-gray-500",
  },
};

export default function ApplicationStatusBadge({ status }) {
  const meta = APPLICATION_STATUS[status] ?? APPLICATION_STATUS.pendente;
  const { Icon } = meta;
  return (
    <span className="inline-flex items-center gap-2">
      <Icon className={`size-4 ${meta.iconClassName}`} aria-hidden />
      <Badge className={meta.className}>{meta.label}</Badge>
    </span>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { Calendar, Check, House, ShieldCheck, Undo2, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import ApplicationStatusBadge from "./application-status-badge";
import { LIMITS } from "@/convex/lib/limits";

const MAX_REASON_LENGTH = LIMITS.rejectionReason; // o mesmo do servidor

// Texto do card "Status da solicitação", por status e por lado.
function statusText(application, pet, isOwner) {
  const { status, closedReason, rejectionReason } = application;

  if (isOwner) {
    switch (status) {
      case "pendente":
        return pet.adoptionState === "em_processo"
          ? "Você já aprovou outra solicitação para este pet. Esta fica em espera: se a outra adoção não der certo, você pode aprová-la."
          : "Leia as respostas ao lado e decida se quer conversar com esta pessoa.";
      case "aprovada":
        return "Você aprovou esta solicitação. Entre em contato com o adotante pelo e-mail ou telefone ao lado e, quando o pet for entregue, confirme a adoção.";
      case "concluida":
        return "Adoção concluída! Obrigado por dar uma nova chance a este pet.";
      case "rejeitada":
        return rejectionReason
          ? `Você rejeitou esta solicitação. Motivo informado: "${rejectionReason}"`
          : "Você rejeitou esta solicitação.";
      case "cancelada":
        return "O adotante cancelou esta solicitação.";
      case "encerrada":
        return closedReason === "nao_deu_certo"
          ? "Encerrada: você informou que a adoção não deu certo."
          : "Encerrada: o pet foi adotado por outra pessoa.";
      default:
        return null;
    }
  }

  switch (status) {
    case "pendente":
      return "Aguardando resposta do doador.";
    case "aprovada":
      return "Sua solicitação foi aprovada! O doador vai entrar em contato com você pelo e-mail ou telefone do seu cadastro.";
    case "concluida":
      return "Adoção concluída! Parabéns pelo novo amigo.";
    case "rejeitada":
      return rejectionReason
        ? `Não foi dessa vez. O doador explicou: "${rejectionReason}"`
        : "Não foi dessa vez. Há muitos outros pets esperando por um lar.";
    case "cancelada":
      return "Você cancelou esta solicitação.";
    case "encerrada":
      if (closedReason === "adotado_por_outro")
        return "Este pet foi adotado por outra pessoa.";
      if (closedReason === "nao_deu_certo")
        return "O doador informou que a adoção não deu certo.";
      return "O pet foi removido do site.";
    default:
      return null;
  }
}

// Ações que pedem confirmação antes de serem feitas.
const CONFIRMS = {
  failed: {
    question:
      "Encerrar esta adoção? O adotante será avisado e o pet voltará a ficar disponível.",
    confirmLabel: "Sim, não deu certo",
  },
  cancel: {
    question:
      "Cancelar sua solicitação? O doador será avisado e você não poderá desfazer.",
    confirmLabel: "Sim, cancelar",
  },
};

export default function ApplicationStatusPanel({ application, pet, isOwner }) {
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(null); // "failed" | "cancel"

  const approve = useMutation(api.applications.approveApplication);
  const reject = useMutation(api.applications.rejectApplication);
  const complete = useMutation(api.applications.completeAdoption);
  const reportFailed = useMutation(api.applications.reportAdoptionFailed);
  const cancel = useMutation(api.applications.cancelApplication);

  const run = async (action, successMessage) => {
    setBusy(true);
    try {
      await action({ id: application._id });
      toast.success(successMessage);
      setRejecting(false);
      setConfirming(null);
    } catch (error) {
      console.error("Erro ao atualizar a solicitação", error);
      toast.error(
        error instanceof ConvexError
          ? error.data
          : "Algo deu errado. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  };

  const { status } = application;
  const otherApproved = pet.adoptionState === "em_processo";
  const showOtherPets =
    !isOwner && ["rejeitada", "cancelada", "encerrada"].includes(status);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Status da solicitação</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <ApplicationStatusBadge status={status} />

          <p className="text-sm text-gray-700">
            {statusText(application, pet, isOwner)}
          </p>

          <div className="flex items-center space-x-2">
            <Calendar className="size-4 text-gray-500" />
            <span className="text-sm text-gray-600">
              Pedido em {new Date(application.createdAt).toLocaleDateString()}
            </span>
          </div>

          {/* confirmação inline para as ações que não têm volta */}
          {confirming ? (
            <div className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-sm text-red-900">
                {CONFIRMS[confirming].question}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    confirming === "failed"
                      ? run(
                          reportFailed,
                          "Adoção encerrada. O pet voltou a ficar disponível.",
                        )
                      : run(cancel, "Solicitação cancelada.")
                  }
                >
                  {CONFIRMS[confirming].confirmLabel}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => setConfirming(null)}
                >
                  Voltar
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* doador: pendente */}
              {isOwner && status === "pendente" && !rejecting && (
                <div className="space-y-3">
                  <Button
                    onClick={() =>
                      run(
                        approve,
                        "Solicitação aprovada. Agora entre em contato com o adotante.",
                      )
                    }
                    disabled={busy || otherApproved}
                    className="w-full bg-green-500 hover:bg-green-600"
                  >
                    <Check className="mr-2 size-4" />
                    Aprovar e entrar em contato
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => setRejecting(true)}
                    disabled={busy}
                    className="w-full"
                  >
                    <X className="mr-2 size-4" />
                    Rejeitar
                  </Button>
                </div>
              )}

              {/* doador: rejeitar com motivo opcional */}
              {isOwner && status === "pendente" && rejecting && (
                <div className="space-y-3">
                  <Label htmlFor="rejectionReason">
                    Motivo (opcional, o adotante vai ver)
                  </Label>
                  <Textarea
                    id="rejectionReason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    maxLength={MAX_REASON_LENGTH}
                    rows={3}
                    placeholder="Ex.: procuro alguém com quintal para ele correr."
                  />
                  <div className="flex gap-2">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        run(
                          ({ id }) => reject({ id, reason }),
                          "Solicitação rejeitada.",
                        )
                      }
                    >
                      Confirmar rejeição
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => setRejecting(false)}
                    >
                      Voltar
                    </Button>
                  </div>
                </div>
              )}

              {/* doador: aprovada */}
              {isOwner && status === "aprovada" && (
                <div className="space-y-3">
                  <Button
                    onClick={() => run(complete, "Adoção confirmada!")}
                    disabled={busy}
                    className="w-full bg-green-500 hover:bg-green-600"
                  >
                    <House className="mr-2 size-4" />
                    Confirmar adoção
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setConfirming("failed")}
                    disabled={busy}
                    className="w-full"
                  >
                    A adoção não deu certo
                  </Button>
                </div>
              )}

              {/* adotante: pode desistir enquanto estiver em aberto */}
              {!isOwner && (status === "pendente" || status === "aprovada") && (
                <Button
                  variant="outline"
                  onClick={() => setConfirming("cancel")}
                  disabled={busy}
                  className="w-full"
                >
                  <Undo2 className="mr-2 size-4" />
                  Cancelar solicitação
                </Button>
              )}
            </>
          )}

          {showOtherPets && (
            <Button asChild className="w-full">
              <Link href="/dashboard/discover">Ver outros pets</Link>
            </Button>
          )}
        </CardContent>
      </Card>

      {/* dicas, para os dois lados, enquanto combinam a adoção */}
      {status === "aprovada" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-green-600" />
              Dicas para uma adoção segura
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-sm text-gray-700">
              <li>Faça o primeiro encontro em um lugar seguro.</li>
              <li>Combine as vacinas e a castração do pet.</li>
            </ul>
          </CardContent>
        </Card>
      )}
    </>
  );
}

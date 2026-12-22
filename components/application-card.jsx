import React from "react";
import { Card, CardContent } from "./ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Calendar, Eye, PawPrint } from "lucide-react";
import ApplicationStatusBadge from "./application-status-badge";
import Link from "next/link";
import { Button } from "./ui/button";

export default function ApplicationCard({ application, type }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1">
            <div className="mb-3 flex items-center gap-3">
              <Avatar className="size-12">
                {application.pet?.image && (
                  <AvatarImage
                    src={application.pet.image}
                    alt={application.pet.name}
                    className="object-cover"
                  />
                )}
                <AvatarFallback>
                  <PawPrint className="size-5" />
                </AvatarFallback>
              </Avatar>

              <div>
                <h3 className="text-lg font-semibold">
                  {application.pet?.name ?? "Pet removido"}
                </h3>
                <p className="text-sm">
                  {type === "sent"
                    ? "Sua solicitação de adoção"
                    : "Solicitação recebida para o seu pet"}
                </p>
              </div>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <Calendar className="size-4" />
                <span>
                  {new Date(application.createdAt).toLocaleDateString()}
                </span>
              </div>

              <ApplicationStatusBadge status={application.status} />
            </div>

            <p className="mb-4 text-sm text-gray-700">
              <strong>Motivo da adoção: </strong>
              {application.applicationData.reason.substring(0, 100)}
              {application.applicationData.reason.length > 100 && "..."}
            </p>
          </div>

          <div className="flex flex-row gap-2">
            <Link href={`/dashboard/applications/${application._id}`}>
              <Button variant="outline" size="sm" className="w-full sm:w-auto">
                <Eye className="mr-2 size-4" />
                Ver detalhes
              </Button>
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

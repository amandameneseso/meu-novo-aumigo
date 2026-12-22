"use client";

import { useQuery, useMutation } from "convex/react";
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
import {
  Ban,
  Bell,
  PawPrint,
  MessageCircle,
  Check,
  CheckCheck,
  Eye,
  House,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import LoadingSpinner from "@/components/loading-spinner";

export default function NotificationsPage() {
  const currentUser = useQuery(api.users.getCurrentUser);
  const notifications = useQuery(
    api.notifications.getNotificationsByUser,
    currentUser ? {} : "skip",
  );
  const markAsRead = useMutation(api.notifications.markAsRead);
  const markAllAsRead = useMutation(api.notifications.markAllAsRead);
  const deleteNotification = useMutation(api.notifications.deleteNotification);

  const hasUnread = notifications?.some((n) => !n.isRead);

  const handleMarkAllAsRead = async () => {
    try {
      const count = await markAllAsRead();
      toast.success(
        count === 1
          ? "1 notificação marcada como lida"
          : `${count} notificações marcadas como lidas`,
      );
    } catch (error) {
      console.error("Erro ao marcar todas como lidas", error);
      toast.error(
        "Falha ao marcar as notificações como lidas. Tente novamente.",
      );
    }
  };

  const handleDelete = async (notificationId) => {
    try {
      await deleteNotification({ id: notificationId });
      toast.success("Notificação excluída");
    } catch (error) {
      console.error("Erro ao excluir notificação", error);
      toast.error("Falha ao excluir a notificação. Tente novamente.");
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await markAsRead({ id: notificationId });
      toast.success("Notificação lida");
    } catch (error) {
      console.error("Erro ao marcar notificação como lida", error);
      toast.error("Falha ao marcar notificação como lida. Tente novamente.");
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "adoption_request":
        return <PawPrint className="size-5 text-orange-500" />;
      case "application_approved":
        return <Check className="size-5 text-green-500" />;
      case "application_completed":
        return <House className="size-5 text-emerald-600" />;
      case "application_rejected":
        return <X className="size-5 text-red-500" />;
      case "application_closed":
        return <Ban className="size-5 text-gray-500" />;
      case "application_canceled":
        return <Undo2 className="size-5 text-orange-500" />;
      case "message": // legado: notificações antigas do chat removido
        return <MessageCircle className="size-5 text-blue-500" />;
      default:
        return <Bell className="size-5 text-gray-500" />;
    }
  };

  // Abrir a notificação também a marca como lida (o número do sininho cai).
  const markReadOnOpen = (notification) => {
    if (!notification.isRead) {
      markAsRead({ id: notification._id }).catch((error) =>
        console.error("Erro ao marcar notificação como lida", error),
      );
    }
  };

  const getNotificationAction = (notification) => {
    // avisos sem solicitação (ex.: a conta da outra pessoa foi excluída)
    if (!notification.relatedId) return null;
    switch (notification.type) {
      case "adoption_request":
      case "application_approved":
      case "application_completed":
      case "application_rejected":
      case "application_closed":
      case "application_canceled":
        // relatedId é o id da solicitação nesses tipos
        return (
          <Link
            href={`/dashboard/applications/${notification.relatedId}`}
            onClick={() => markReadOnOpen(notification)}
          >
            <Button size="sm" variant="outline">
              Ver solicitação
            </Button>
          </Link>
        );
      default:
        return null;
    }
  };

  if (!currentUser) return <LoadingSpinner />;

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-gray-900">
            Notificações
          </h1>
          <p>Mantenha-se atualizado(a) sobre seus pedidos de adoção.</p>
        </div>
        {hasUnread && (
          <Button variant="outline" size="sm" onClick={handleMarkAllAsRead}>
            <CheckCheck className="mr-2 size-4" />
            Marcar todas como lidas
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {notifications && notifications.length > 0 ? (
          notifications.map((notification) => (
            <Card
              key={notification._id}
              className={`transition-all duration-200 ${!notification.isRead ? "border-orange-200 bg-orange-50" : "hover:shadow-sm"}`}
            >
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="shrink-0">
                    {getNotificationIcon(notification.type)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="mb-1 flex items-center space-x-2">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {notification.title}
                          </h3>
                          {!notification.isRead && (
                            <Badge variant="default" className="bg-orange-500">
                              Novo
                            </Badge>
                          )}
                        </div>

                        <p className="mb-2 text-gray-700">
                          {notification.message}
                        </p>
                        <p className="text-sm text-gray-500">
                          {new Date(
                            notification.createdAt,
                          ).toLocaleDateString()}{" "}
                          às{" "}
                          {new Date(
                            notification.createdAt,
                          ).toLocaleTimeString()}
                        </p>
                      </div>

                      <div className="ml-4 flex items-center space-x-2">
                        {!notification.isRead && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleMarkAsRead(notification._id)}
                            title="Marcar notificação como lida"
                          >
                            <Eye className="size-4" />
                          </Button>
                        )}
                        {getNotificationAction(notification)}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(notification._id)}
                          title="Excluir notificação"
                          aria-label="Excluir notificação"
                        >
                          <Trash2 className="size-4 text-gray-500" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card className="py-12 text-center">
            <CardContent>
              <Bell className="mx-auto mb-4 size-12 text-gray-400" />
              <h3 className="mb-2 text-lg font-semibold text-gray-900">
                Nenhuma notificação ainda.
              </h3>
              <p className="mb-4">
                Você receberá notificações quando alguém enviar uma solicitação
                de adoção aos seus pets ou quando houver atualizações sobre suas
                solicitações.
              </p>

              <Link href="/dashboard/discover">
                <Button>Ver pets</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

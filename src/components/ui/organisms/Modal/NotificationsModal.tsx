"use client";
import React from "react";
import { X, Bell, Check, CircleAlert, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/atoms/button";

import { useGsapModal } from "@/hooks/use-gsap-modal";

interface NotificationItem {
  id: string;
  isRead?: boolean;
  message?: string;
  description?: string;
  time?: string;
  type?: "NEW" | "ACCEPTED" | "REJECTED" | "DELAYED" | "UPDATE" | "CANCELLED";
}

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications?: NotificationItem[];
  unreadCount?: number;
}

export default function NotificationsModal({
  isOpen,
  onClose,
  notifications = [],
  unreadCount = 0,
}: NotificationsModalProps) {
  const { isAnimating, overlayRef, panelRef, contentRef, handleClose } =
    useGsapModal({
      isOpen,
      onClose,
    });

  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      <div
        ref={overlayRef}
        className="fixed inset-0 z-50 bg-black/20 backdrop-blur-xs"
        onClick={handleClose}
      />

      <div
        ref={panelRef}
        className="fixed top-4 right-10 z-50 h-[calc(100vh-2rem)] w-[400px] bg-background border border-border shadow-2xl rounded-lg"
      >
        <div className="flex flex-col h-full">
          <div className="px-5 py-4 rounded-t-lg">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-semibold text-foreground">
                Notificaciones
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClose}
                className="p-1"
                disabled={isAnimating}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Tienes {unreadCount} notificaciones nuevas
            </p>
          </div>

          <div ref={contentRef} className="flex-1 overflow-y-auto">
            <div className="px-5 py-4">
              <h3 className="text-sm font-semibold text-foreground mb-4">
                Hoy
              </h3>

              <div className="space-y-4">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4">
                      <Bell className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">
                      Sin notificaciones
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      No tienes notificaciones por el momento.
                    </p>
                  </div>
                ) : (
                  notifications.map((notification, index) => (
                    <div
                      key={`item-notification-${index}`}
                      className="py-4 px-2 rounded-lg"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 mt-1">
                          {notification.type === "NEW" && (
                            <div className="size-9 bg-primary-foreground rounded-full flex items-center justify-center">
                              <Bell className="size-6 text-sky-500 dark:text-sky-400" />
                            </div>
                          )}
                          {["ACCEPTED", "UPDATE"].includes(
                            notification.type || "",
                          ) && (
                            <div className="size-9 bg-primary-foreground rounded-full flex items-center justify-center">
                              <Check className="size-6 text-green-500 dark:text-green-400" />
                            </div>
                          )}
                          {notification.type === "DELAYED" && (
                            <div className="size-9 bg-primary-foreground rounded-full flex items-center justify-center">
                              <TriangleAlert className="size-6 text-yellow-400" />
                            </div>
                          )}
                          {["REJECTED", "CANCELLED"].includes(
                            notification.type || "",
                          ) && (
                            <div className="size-9 bg-primary-foreground rounded-full flex items-center justify-center">
                              <CircleAlert className="size-6 text-red-600 dark:text-red-400" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-medium text-foreground mb-1">
                            {notification.message}
                          </h4>
                          <p className="text-sm text-muted-foreground mb-2">
                            {notification.description}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {notification.time}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

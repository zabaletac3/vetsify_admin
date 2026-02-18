"use client";
import React from "react";
import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/atoms/button";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/atoms/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/atoms/breadcrumb";

import { ModeToggle } from "@/components/ui/molecules/mode-toggle";

import { AppSidebar } from "@/components/ui/organisms/Sidebar/AppSidebar";
import NotificationsModal from "@/components/ui/organisms/Modal/NotificationsModal";

import LayoutOne from "@/components/ui/layouts/base/LayoutOne";

import { useBreadcrumbs } from "@/hooks/use-breadcrumbs";
import { useNotifications } from "@/hooks/use-notifications";

interface TemplateAdminProps {
  children?: React.ReactNode;
}

export default function TemplateAdmin({ children }: TemplateAdminProps) {
  const router = useRouter();
  const { breadcrumbs } = useBreadcrumbs();
  const { isOpen, openNotifications, closeNotifications } = useNotifications();

  const unreadNotifications: number = 3;

  return (
    <>
      <LayoutOne
        header={
          <div className="flex justify-between items-center ml-10">
            <Breadcrumb>
              <BreadcrumbList>
                {breadcrumbs.map((item, index) => (
                  <React.Fragment key={item.href}>
                    {index > 0 && (
                      <span className="text-muted-foreground mx-2">/</span>
                    )}
                    <BreadcrumbItem>
                      {item.isCurrentPage ? (
                        <BreadcrumbPage>{item.label}</BreadcrumbPage>
                      ) : item.isClickable ? (
                        <button
                          onClick={() => router.push(item.href)}
                          className="hover:text-foreground transition-colors text-muted-foreground"
                        >
                          {item.label}
                        </button>
                      ) : (
                        <span className="text-muted-foreground cursor-default">
                          {item.label}
                        </span>
                      )}
                    </BreadcrumbItem>
                  </React.Fragment>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
            <div className="flex gap-3">
              <div className="flex gap-2 items-center">
                <ModeToggle />
                <Button
                  variant="ghost"
                  onClick={openNotifications}
                  className={unreadNotifications > 0 ? "relative" : ""}
                >
                  {unreadNotifications > 0 && (
                    <span className="absolute top-0 right-1 bg-red-500 text-white text-xs rounded-full size-4 flex items-center justify-center">
                      <span className="text-[10px]">
                        {unreadNotifications > 9 ? "9+" : unreadNotifications}
                      </span>
                    </span>
                  )}
                  <Bell className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        }
        sidebar={
          <div className="relative z-[9]">
            <SidebarProvider>
              <AppSidebar />
              <div className="absolute top-5 -right-11">
                <SidebarTrigger />
              </div>
            </SidebarProvider>
          </div>
        }
        content={children || <div />}
      />

      <NotificationsModal isOpen={isOpen} onClose={closeNotifications} />
    </>
  );
}

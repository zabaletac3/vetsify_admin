"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, Settings } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/atoms/dropdown-menu";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarMenuSub,
  SidebarMenuSubButton,
} from "@/components/ui/atoms/sidebar";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/atoms/avatar";

import { TruncatedText } from "@/components/ui/molecules/text/truncated-text";

import { useSidebarSelection } from "@/hooks/use-sidebar-selection";
import { useSidebar } from "@/hooks/use-sidebar";

import { SidebarSubItem } from "@/types/sidebar";

export function AppSidebar() {
  const router = useRouter();
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({});
  const { items, user, handleLogout, handleSettings } = useSidebar();
  const { isItemSelected, isGroupSelected } = useSidebarSelection(items);

  function toggleSubmenu(title: string) {
    setOpenSubmenus((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  }

  function shouldOpenSubmenu(itemTitle: string) {
    return items.some((group) =>
      group.modules.some(
        (item) =>
          item.title === itemTitle &&
          item.submenu &&
          item.submenu.some((subItem: SidebarSubItem) =>
            isItemSelected(group.groupLabel, itemTitle, subItem.title),
          ),
      ),
    );
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex gap-3 items-center py-3.5 px-5 group-data-[collapsible=icon]:hidden">
          <div className="flex items-center justify-center size-8 bg-primary rounded-lg">
            <span className="text-primary-foreground font-bold text-sm">V</span>
          </div>
          <span className="font-semibold text-lg">Vetsify</span>
        </div>
        <div className="hidden group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center py-2">
          <div className="flex items-center justify-center size-8 bg-primary rounded-lg">
            <span className="text-primary-foreground font-bold text-sm">V</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {items.map((group, groupIndex) => (
          <SidebarGroup key={`${group.groupLabel}-${groupIndex}`}>
            <SidebarGroupLabel
              className={
                isGroupSelected(group.groupLabel)
                  ? "text-primary font-medium"
                  : ""
              }
            >
              {group.groupLabel}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.modules.map((item, index) => {
                  const isSelected = isItemSelected(
                    group.groupLabel,
                    item.title,
                  );
                  // const hasSelectedSubItem = item.submenu?.some(
                  //   (subItem: SidebarSubItem) =>
                  //     isItemSelected(
                  //       group.groupLabel,
                  //       item.title,
                  //       subItem.title,
                  //     ),
                  // );
                  const shouldBeOpen =
                    openSubmenus[item.title] || shouldOpenSubmenu(item.title);

                  return (
                    <SidebarMenuItem key={`${item.title}-${index}`}>
                      <SidebarMenuButton
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "font-medium bg-sidebar-accent text-primary"
                            : ""
                        }`}
                        onClick={() => {
                          if (item.submenu) {
                            toggleSubmenu(item.title);
                          } else if (item.url) {
                            router.push(item.url);
                          }
                        }}
                        data-state={shouldBeOpen ? "open" : "closed"}
                        tooltip={item.title}
                      >
                        <item.icon className="h-4 w-4" />
                        <span className="group-data-[collapsible=icon]:hidden">
                          {item.title}
                        </span>
                        {item.submenu && (
                          <ChevronDown
                            className="ml-auto h-4 w-4 transition-transform duration-200 group-data-[collapsible=icon]:hidden"
                            style={{
                              transform: shouldBeOpen
                                ? "rotate(180deg)"
                                : "none",
                            }}
                          />
                        )}
                      </SidebarMenuButton>

                      {item.submenu && shouldBeOpen && (
                        <SidebarMenuSub>
                          {item.submenu.map(
                            (subItem: SidebarSubItem, subIndex: number) => {
                              const isSubItemSelected = isItemSelected(
                                group.groupLabel,
                                item.title,
                                subItem.title,
                              );

                              return (
                                <SidebarMenuSubButton
                                  key={`${subItem.title}-${subIndex}`}
                                  onClick={() => router.push(subItem.url)}
                                  className={`transition-colors ${
                                    isSubItemSelected
                                      ? "font-medium bg-sidebar-accent text-primary"
                                      : ""
                                  }`}
                                >
                                  <TruncatedText text={subItem.title} />
                                </SidebarMenuSubButton>
                              );
                            },
                          )}
                        </SidebarMenuSub>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild className="bg-transparent">
                <SidebarMenuButton
                  size="lg"
                  variant="outline"
                  className="w-full justify-start gap-3"
                  tooltip="Usuario"
                >
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage
                      src={
                        user?.avatar ||
                        user?.profileImage ||
                        "https://github.com/shadcn.png"
                      }
                    />
                    <AvatarFallback>
                      {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col items-start group-data-[collapsible=icon]:hidden">
                    <span className="font-semibold text-sm">
                      {user?.name || "Usuario"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {user?.email || ""}
                    </span>
                  </div>
                  <ChevronDown className="ml-auto h-4 w-4 shrink-0 opacity-50 group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" side="right">
                <DropdownMenuItem onClick={handleSettings}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Ajustes</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Cerrar sesión</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

"use client";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { Users, Home } from "lucide-react";

import { RootState } from "@/state/store";
import { logout } from "@/state/authSlice";
import { SidebarGroup } from "@/types/sidebar";

const SIDEBAR_ITEMS: SidebarGroup[] = [
  {
    groupLabel: "Principal",
    modules: [
      {
        title: "Dashboard",
        icon: Home,
        url: "/admin",
      },
    ],
  },
  {
    groupLabel: "Gestión",
    modules: [
      {
        title: "Owners",
        icon: Users,
        url: "/admin/owners",
      },
    ],
  },
];

export const useSidebar = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user } = useSelector((state: RootState) => state.auth);

  function handleLogout() {
    dispatch(logout());
    router.push("/auth/login");
  }

  function handleSettings() {
    router.push("/admin/settings/profile");
  }

  return {
    user,
    items: SIDEBAR_ITEMS,
    handleLogout,
    handleSettings,
  };
};

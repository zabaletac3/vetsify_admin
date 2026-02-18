export interface SidebarSubItem {
  title: string;
  url: string;
}

export interface SidebarItem {
  title: string;
  url?: string;
  submenu?: SidebarSubItem[];
  icon: React.ComponentType<{ className?: string }>;
}

export interface SidebarGroup {
  groupLabel: string;
  modules: SidebarItem[];
}

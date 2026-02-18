"use client";
import { useMemo } from "react";
import { usePathname } from "next/navigation";

import { SidebarSubItem, SidebarGroup } from "@/types/sidebar";

export const useSidebarSelection = (items: SidebarGroup[]) => {
  const pathname = usePathname();

  const selectedItems = useMemo(() => {
    const selected: {
      groupLabel: string;
      itemTitle: string;
      subItemTitle?: string;
    }[] = [];

    items.forEach((group) => {
      group.modules.forEach((item) => {
        if (item.url && pathname === item.url) {
          selected.push({
            groupLabel: group.groupLabel,
            itemTitle: item.title,
          });
        }

        if (item.submenu) {
          item.submenu.forEach((subItem: SidebarSubItem) => {
            if (pathname === subItem.url) {
              selected.push({
                groupLabel: group.groupLabel,
                itemTitle: item.title,
                subItemTitle: subItem.title,
              });
            }
          });
        }

        if (item.url && pathname.startsWith(item.url) && item.url !== "/") {
          selected.push({
            groupLabel: group.groupLabel,
            itemTitle: item.title,
          });
        }

        if (item.submenu) {
          item.submenu.forEach((subItem: SidebarSubItem) => {
            if (pathname.startsWith(subItem.url) && subItem.url !== "/") {
              selected.push({
                groupLabel: group.groupLabel,
                itemTitle: item.title,
                subItemTitle: subItem.title,
              });
            }
          });
        }
      });
    });

    return selected;
  }, [pathname, items]);

  const isItemSelected = (
    groupLabel: string,
    itemTitle: string,
    subItemTitle?: string,
  ) => {
    return selectedItems.some(
      (selected) =>
        selected.groupLabel === groupLabel &&
        selected.itemTitle === itemTitle &&
        (!subItemTitle || selected.subItemTitle === subItemTitle),
    );
  };

  const isGroupSelected = (groupLabel: string) => {
    return selectedItems.some((selected) => selected.groupLabel === groupLabel);
  };

  const getSelectedItem = () => {
    return selectedItems[0] || null;
  };

  return {
    selectedItems,
    isItemSelected,
    isGroupSelected,
    getSelectedItem,
    currentPath: pathname,
  };
};

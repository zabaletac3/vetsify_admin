import { usePathname } from "next/navigation";

interface BreadcrumbItem {
  label: string;
  href: string;
  isCurrentPage: boolean;
  isClickable: boolean;
}

export function useBreadcrumbs() {
  const pathname = usePathname();

  function getBreadcrumbs(): BreadcrumbItem[] {
    const paths = pathname.split("/").filter((path) => {
      return path && path !== "admin" && !/^[0-9a-fA-F]{24}$/.test(path);
    });

    const routeLabels: Record<string, string> = {
      dashboard: "Panel de Control",
      owners: "Propietarios",
      users: "Usuarios",
      patients: "Pacientes",
      settings: "Configuración",
      profile: "Perfil",
      account: "Mi cuenta",
      create: "Crear nuevo",
      information: "Información",
    };

    const nonClickableItems = ["settings"];

    if (paths.length === 0) {
      return [];
    }

    const fullPath = pathname.split("/");
    return paths.map((path, index) => {
      const currentIndex = fullPath.findIndex((p) => p === path);
      const pathSegments = fullPath.slice(2, currentIndex + 1);
      const href = `/admin/${pathSegments.join("/")}`;

      const isClickable =
        !nonClickableItems.includes(path) && !/^\d+$/.test(path);

      return {
        label:
          routeLabels[path] || path.charAt(0).toUpperCase() + path.slice(1),
        href,
        isCurrentPage: index === paths.length - 1,
        isClickable,
      };
    });
  }

  return {
    breadcrumbs: getBreadcrumbs(),
  };
}

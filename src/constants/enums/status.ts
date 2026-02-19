import { CheckCircle, XCircle } from "lucide-react";
import { LucideIcon } from "lucide-react";

export enum OwnerStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
}

export interface StatusConfig {
  icon: LucideIcon;
  label: string;
  className: string;
}

export const ownerStatusConfig: Record<OwnerStatus, StatusConfig> = {
  [OwnerStatus.ACTIVE]: {
    icon: CheckCircle,
    label: "Activo",
    className: "text-green-600 dark:text-green-400",
  },
  [OwnerStatus.INACTIVE]: {
    icon: XCircle,
    label: "Inactivo",
    className: "text-red-600 dark:text-red-400",
  },
};

export const getOwnerStatus = (
  deletedAt: string | null | undefined,
): OwnerStatus => {
  return deletedAt ? OwnerStatus.INACTIVE : OwnerStatus.ACTIVE;
};

import { useMemo } from "react";
import { Owner, OwnerQueryParams } from "@/types/owner";
import { useGetOwnersQuery } from "@/core/repositories/ownerRepository";
import { useMockOwnersService } from "./ownerService.mock";
import {
  getOwnerStatus,
  ownerStatusConfig,
  OwnerStatus,
} from "@/constants/enums/status";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

export interface ListOwnerProps {
  _id: string;
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  date: string;
  dateIso: string;
  status: OwnerStatus;
  statusConfig: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    className: string;
  };
}

const formatOwnerDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString("es-ES", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const mapOwner = (owner: Owner): ListOwnerProps => ({
  _id: owner._id,
  id: owner._id.slice(-8).toUpperCase(),
  name: owner.name || "N/A",
  email: owner.email || "N/A",
  phone: owner.phone || "N/A",
  address: owner.address || "Sin dirección",
  date: formatOwnerDate(owner.created_at),
  dateIso: owner.created_at,
  status: getOwnerStatus(owner.deleted_at),
  statusConfig: ownerStatusConfig[getOwnerStatus(owner.deleted_at)],
});

function useApiOwnersService(params: OwnerQueryParams = {}) {
  const { data, isLoading, isError, refetch } = useGetOwnersQuery(params);

  // Extraer items antes del useMemo para evitar problemas con dependencias
  const items = data?.data?.items;

  const mappedData = useMemo((): ListOwnerProps[] => {
    if (!items) return [];
    return items.map(mapOwner);
  }, [items]);

  return {
    data: mappedData,
    total: data?.data?.total || 0,
    totalPages: data?.data?.totalPages || 0,
    isLoading,
    isError,
    refetch,
    currentPage: Math.floor((params.skip || 0) / (params.limit || 10)) + 1,
    pageSize: params.limit || 10,
  };
}

export function useAllOwnersService(params: OwnerQueryParams = {}) {
  // Llamar ambos hooks (regla de React: hooks no deben ser condicionales)
  const mockService = useMockOwnersService(params);
  const apiService = useApiOwnersService(params);

  // Retornar el servicio según la configuración
  return USE_MOCK ? mockService : apiService;
}

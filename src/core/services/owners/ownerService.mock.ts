import { useState, useEffect, useCallback } from "react";
import {
  OwnerQueryParams,
  OwnerApiResponse,
  OwnerSummaryResponse,
} from "@/types/owner";
import {
  mockOwners,
  mockOwnerSummaryResponse,
  generateMockHistory,
  generateMockDocuments,
  generateMockPatients,
  generateMockLastVisit,
} from "@/app/(routes)/admin/owners/mockData";
import { ListOwnerProps } from "@/core/services/owners/allOwners";
import { getOwnerStatus, ownerStatusConfig } from "@/constants/enums/status";

const LATENCY_MIN = 500;
const LATENCY_MAX = 800;

const simulateLatency = (): Promise<void> => {
  const delay =
    Math.floor(Math.random() * (LATENCY_MAX - LATENCY_MIN + 1)) + LATENCY_MIN;
  return new Promise((resolve) => setTimeout(resolve, delay));
};

export async function fetchMockOwners(
  params: OwnerQueryParams = {},
): Promise<OwnerApiResponse> {
  await simulateLatency();

  let filteredItems = [...mockOwners];

  if (params.search) {
    const searchLower = params.search.toLowerCase();
    filteredItems = filteredItems.filter(
      (owner) =>
        owner.name.toLowerCase().includes(searchLower) ||
        owner.email.toLowerCase().includes(searchLower) ||
        owner.phone.includes(searchLower),
    );
  }

  if (params.startDate) {
    const startDate = new Date(params.startDate);
    filteredItems = filteredItems.filter(
      (owner) => new Date(owner.created_at) >= startDate,
    );
  }

  if (params.endDate) {
    const endDate = new Date(params.endDate);
    filteredItems = filteredItems.filter(
      (owner) => new Date(owner.created_at) <= endDate,
    );
  }

  filteredItems.sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  const total = filteredItems.length;
  const limit = params.limit || 10;
  const skip = params.skip || 0;
  const totalPages = Math.ceil(total / limit);
  const page = Math.floor(skip / limit) + 1;

  const paginatedItems = filteredItems.slice(skip, skip + limit);

  return {
    success: true,
    data: {
      items: paginatedItems,
      total,
      page,
      limit,
      totalPages,
    },
  };
}

export async function fetchMockOwnerSummary(): Promise<OwnerSummaryResponse> {
  await simulateLatency();
  return mockOwnerSummaryResponse;
}

export function useMockOwnersService(params: OwnerQueryParams = {}) {
  const [data, setData] = useState<ListOwnerProps[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setIsError(false);

    try {
      const response = await fetchMockOwners(params);

      if (response.success) {
        const mappedData: ListOwnerProps[] = response.data.items.map(
          (owner) => ({
            _id: owner._id,
            id: owner._id.slice(-8).toUpperCase(),
            name: owner.name || "N/A",
            email: owner.email || "N/A",
            phone: owner.phone || "N/A",
            address: owner.address || "Sin dirección",
            date: new Date(owner.created_at).toLocaleDateString("es-ES", {
              weekday: "short",
              day: "2-digit",
              month: "short",
              year: "numeric",
            }),
            dateIso: owner.created_at,
            status: getOwnerStatus(owner.deleted_at),
            statusConfig: ownerStatusConfig[getOwnerStatus(owner.deleted_at)],
          }),
        );

        setData(mappedData);
        setTotal(response.data.total);
        setTotalPages(response.data.totalPages);
        setCurrentPage(response.data.page);
        setPageSize(response.data.limit);
      } else {
        setIsError(true);
      }
    } catch {
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }, [params]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refetch = useCallback(() => {
    loadData();
  }, [loadData]);

  return {
    data,
    total,
    totalPages,
    isLoading,
    isError,
    refetch,
    currentPage,
    pageSize,
  };
}

export function useMockOwnerSummaryService() {
  const [data, setData] = useState<OwnerSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadSummary = async () => {
      setIsLoading(true);
      try {
        const response = await fetchMockOwnerSummary();
        setData(response);
      } catch {
        // Error loading summary
      } finally {
        setIsLoading(false);
      }
    };

    loadSummary();
  }, []);

  return {
    data,
    isLoading,
  };
}

export async function fetchMockOwnerById(ownerId: string): Promise<{
  success: boolean;
  data: import("@/types/owner").OwnerWithDetails;
}> {
  await simulateLatency();
  const owner = mockOwners.find((o) => o._id === ownerId);
  if (!owner)
    return {
      success: false,
      data: {} as import("@/types/owner").OwnerWithDetails,
    };

  return {
    success: true,
    data: {
      ...owner,
      history: generateMockHistory(ownerId),
      documents: generateMockDocuments(ownerId),
      patients: generateMockPatients(ownerId),
      lastVisit: generateMockLastVisit(ownerId),
    },
  };
}

export function useMockOwnerByIdService(ownerId: string) {
  const [data, setData] = useState<
    import("@/types/owner").OwnerWithDetails | null
  >(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const loadOwner = useCallback(async () => {
    if (!ownerId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setIsError(false);
    try {
      const res = await fetchMockOwnerById(ownerId);
      if (res.success) setData(res.data);
      else setIsError(true);
    } catch {
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    loadOwner();
  }, [loadOwner]);

  const refetch = useCallback(() => {
    loadOwner();
  }, [loadOwner]);

  return { data, isLoading, isError, refetch };
}

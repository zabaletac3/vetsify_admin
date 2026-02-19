"use client";

import { useState, useCallback } from "react";
import { Users, UserCheck, UserPlus, Heart, LucideIcon } from "lucide-react";
import { useSelector } from "react-redux";
import { RootState } from "@/state/store";

import { OwnerQueryParams } from "@/types/owner";
import { useAllOwnersService } from "@/core/services/owners/allOwners";
import { useGetOwnerSummaryQuery } from "@/core/repositories/ownerRepository";
import { useMockOwnerSummaryService } from "@/core/services/owners/ownerService.mock";
import { useDebouncedSearch } from "@/hooks/use-debounced-search";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

interface SummaryCard {
  title: string;
  icon: LucideIcon;
  getValue: number;
  footer: string;
}

export function useOwnersViewModel() {
  // const { user } = useSelector((state: RootState) => state.auth);

  const [queryParams, setQueryParams] = useState<OwnerQueryParams>({
    limit: 10,
    skip: 0,
  });

  const {
    data: owners,
    isLoading: isLoadingOwners,
    refetch: refetchOwners,
    total,
    totalPages,
    currentPage: serviceCurrentPage,
    pageSize: servicePageSize,
  } = useAllOwnersService(queryParams);

  const apiSummary = useGetOwnerSummaryQuery();
  const mockSummary = useMockOwnerSummaryService();

  const summary = USE_MOCK ? mockSummary.data : apiSummary.data;
  const isLoadingSummary = USE_MOCK
    ? mockSummary.isLoading
    : apiSummary.isLoading;

  const mapSummaryToCards = useCallback(() => {
    const cards: SummaryCard[] = [
      {
        title: "Total Propietarios",
        icon: Users,
        getValue: summary?.data?.total || 0,
        footer: "Registrados en el sistema",
      },
      {
        title: "Activos",
        icon: UserCheck,
        getValue: summary?.data?.active || 0,
        footer: "Actualizado recientemente",
      },
      {
        title: "Nuevos este mes",
        icon: UserPlus,
        getValue: summary?.data?.newThisMonth || 0,
        footer: "Registrados recientemente",
      },
      {
        title: "Con mascotas",
        icon: Heart,
        getValue: summary?.data?.withPatients || 0,
        footer: "Con pacientes asociados",
      },
    ];
    return cards;
  }, [summary]);

  const summaryCards = mapSummaryToCards();

  const updateQueryParams = useCallback(
    (newParams: Partial<OwnerQueryParams>) => {
      setQueryParams((prev) => ({ ...prev, ...newParams }));
    },
    [],
  );

  const { setSearchTerm } = useDebouncedSearch(
    useCallback(
      (searchTerm: string) => {
        updateQueryParams({
          search: searchTerm || undefined,
          skip: 0,
        });
      },
      [updateQueryParams],
    ),
    300,
  );

  const handleSearch = useCallback(
    (searchTerm: string) => {
      setSearchTerm(searchTerm);
    },
    [setSearchTerm],
  );

  const handlePageChange = useCallback(
    (page: number) => {
      const skip = (page - 1) * (queryParams.limit || 10);
      updateQueryParams({ skip });
    },
    [queryParams.limit, updateQueryParams],
  );

  const handleDateRangeChange = useCallback(
    (dateRange: { startDate?: string; endDate?: string }) => {
      updateQueryParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        skip: 0,
      });
    },
    [updateQueryParams],
  );

  return {
    owners,
    summaryCards,
    isLoadingOwners,
    isLoadingSummary,
    currentPage: serviceCurrentPage,
    pageSize: servicePageSize,
    totalPages: totalPages || 0,
    total: total || 0,
    handleSearch,
    handlePageChange,
    refetchOwners,
    handleDateRangeChange,
  };
}

"use client";
import { useState, useCallback, useMemo } from "react";
import { toast } from "sonner";
import {
  OwnerWithDetails,
  OwnerHistoryItem,
  OwnerDocument,
} from "@/types/owner";
import { useMockOwnerByIdService } from "@/core/services/owners/ownerService.mock";
import { ApplicantInformationItem } from "@/components/ui/organisms/Cards/ReviewInfo/InfoCard";
import { NavLink } from "@/components/ui/molecules/navigationMenu/ReviewNavigation";
import { format } from "date-fns";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

const PAGE_SIZE = 10;

function useApiOwnerByIdService(ownerId: string) {
  return {
    data: null as OwnerWithDetails | null,
    isLoading: true,
    isError: false,
    refetch: () => {},
  };
}

export function useOwnerInformationViewModel(ownerId: string) {
  const [activeTab, setActiveTab] = useState("information");
  const [historyPage, setHistoryPage] = useState(1);
  const [documentsPage, setDocumentsPage] = useState(1);

  const mockService = useMockOwnerByIdService(ownerId);
  const apiService = useApiOwnerByIdService(ownerId);
  const {
    data: owner,
    isLoading,
    isError,
    refetch,
  } = USE_MOCK ? mockService : apiService;

  const navigationItems: NavLink[] = useMemo(
    () => [
      { href: "information", label: "Información" },
      { href: "history", label: "Historial" },
      { href: "documents", label: "Documentos" },
    ],
    [],
  );

  const handleTabChange = useCallback((tabId: string) => {
    setActiveTab(tabId);
  }, []);

  const handleHistoryPageChange = useCallback((page: number) => {
    setHistoryPage(page);
  }, []);

  const handleDocumentsPageChange = useCallback((page: number) => {
    setDocumentsPage(page);
  }, []);

  const handleUploadDocuments = useCallback((files: File[]) => {
    toast.success(`${files.length} archivo(s) subido(s) correctamente`);
  }, []);

  const handleDownloadDocument = useCallback((document: OwnerDocument) => {
    toast.success(`Descargando ${document.name}`);
  }, []);

  const handleDeleteDocument = useCallback((document: OwnerDocument) => {
    toast.success(`Documento ${document.name} eliminado`);
  }, []);

  const contactInformation: ApplicantInformationItem[] = useMemo(() => {
    if (!owner) return [];
    return [
      {
        itemOne: { title: "Email", description: owner.email || "Sin email" },
        itemTwo: {
          title: "Teléfono",
          description: owner.phone || "Sin teléfono",
        },
      },
      {
        itemOne: {
          title: "Dirección",
          description: owner.address || "Sin dirección",
        },
      },
    ];
  }, [owner]);

  const metadataInformation: ApplicantInformationItem[] = useMemo(() => {
    if (!owner) return [];
    const items: ApplicantInformationItem[] = [
      {
        itemOne: {
          title: "Fecha de creación",
          description: format(
            new Date(owner.created_at),
            "d 'de' MMMM 'de' yyyy",
          ),
        },
        itemTwo: {
          title: "Última actualización",
          description: format(
            new Date(owner.updated_at),
            "d 'de' MMMM 'de' yyyy",
          ),
        },
      },
    ];
    if (owner.deleted_at) {
      items.push({
        itemOne: {
          title: "Desactivado el",
          description: format(
            new Date(owner.deleted_at),
            "d 'de' MMMM 'de' yyyy",
          ),
        },
      });
    }
    return items;
  }, [owner]);

  const historyInformation: OwnerHistoryItem[] = useMemo(() => {
    return owner?.history || [];
  }, [owner]);

  const documentsInformation: OwnerDocument[] = useMemo(() => {
    return owner?.documents || [];
  }, [owner]);

  const historyPagination = useMemo(() => {
    const totalItems = historyInformation.length;
    const totalPages = Math.ceil(totalItems / PAGE_SIZE);
    return {
      currentPage: historyPage,
      totalItems,
      totalPages,
      pageSize: PAGE_SIZE,
    };
  }, [historyInformation, historyPage]);

  const documentsPagination = useMemo(() => {
    const totalItems = documentsInformation.length;
    const totalPages = Math.ceil(totalItems / PAGE_SIZE);
    return {
      currentPage: documentsPage,
      totalItems,
      totalPages,
      pageSize: PAGE_SIZE,
    };
  }, [documentsInformation, documentsPage]);

  const handleEdit = useCallback(
    () =>
      toast("Editar propietario", {
        description: "Funcionalidad en desarrollo",
      }),
    [],
  );
  const handleToggleStatus = useCallback(() => {
    if (!owner) return;
    const newStatus = owner.deleted_at ? "activar" : "desactivar";
    toast(
      `${newStatus === "activar" ? "Activando" : "Desactivando"} propietario`,
      { description: `El propietario será ${newStatus}ado` },
    );
  }, [owner]);

  return {
    owner,
    isLoading,
    isError,
    refetch,
    navigationItems,
    activeTab,
    handleTabChange,
    contactInformation,
    metadataInformation,
    historyInformation,
    documentsInformation,
    historyPagination,
    documentsPagination,
    handleHistoryPageChange,
    handleDocumentsPageChange,
    handleUploadDocuments,
    handleDownloadDocument,
    handleDeleteDocument,
    handleEdit,
    handleToggleStatus,
  };
}

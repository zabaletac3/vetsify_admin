"use client";
import { useState, useCallback, useMemo } from "react";
import { toast } from "sonner";
import {
  OwnerWithDetails,
  OwnerHistoryItem,
  OwnerDocument,
} from "@/types/owner";
import { useMockOwnerByIdService } from "@/core/services/owners/ownerService.mock";
import { useOwnerService } from "@/core/services/owners/ownerService";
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

  // Estados para los dialogs de edición
  const [isContactDialogOpen, setIsContactDialogOpen] = useState(false);

  const mockService = useMockOwnerByIdService(ownerId);
  const apiService = useApiOwnerByIdService(ownerId);
  const { updateOwnerService } = useOwnerService();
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

  const resumenInformation: ApplicantInformationItem[] = useMemo(() => {
    if (!owner) return [];
    const patientsCount = owner.patients?.length || 0;
    const items: ApplicantInformationItem[] = [
      {
        itemOne: {
          title: "Mascotas registradas",
          description: `${patientsCount} ${patientsCount === 1 ? "mascota" : "mascotas"}`,
        },
        itemTwo: {
          title: "Citas programadas este mes",
          description: "2 citas",
        },
      },
      {
        itemOne: {
          title: "Saldo pendiente",
          description: "$150.000 COP",
        },
      },
    ];
    return items;
  }, [owner]);

  const historyInformation: OwnerHistoryItem[] = useMemo(() => {
    return owner?.history || [];
  }, [owner]);

  const documentsInformation: OwnerDocument[] = useMemo(() => {
    return owner?.documents || [];
  }, [owner]);

  const lastVisitInformation: ApplicantInformationItem[] = useMemo(() => {
    if (!owner?.lastVisit) return [];
    const visit = owner.lastVisit;
    const statusLabels: Record<string, string> = {
      completed: "Completada",
      in_progress: "En progreso",
      cancelled: "Cancelada",
    };
    return [
      {
        itemOne: {
          title: "Fecha",
          description: format(new Date(visit.date), "d 'de' MMMM 'de' yyyy"),
        },
        itemTwo: {
          title: "Mascota",
          description: visit.patientName,
        },
      },
      {
        itemOne: {
          title: "Veterinario",
          description: visit.veterinarian,
        },
        itemTwo: {
          title: "Tipo de servicio",
          description: visit.serviceType,
        },
      },
    ];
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

  // Handlers para los dialogs de edición
  const handleOpenContactDialog = useCallback(() => {
    setIsContactDialogOpen(true);
  }, []);

  const handleSaveContactInfo = useCallback(
    async (data: { email: string; phone: string; address: string }) => {
      if (!owner) return;
      await updateOwnerService(owner._id, {
        email: data.email,
        phone: data.phone,
        address: data.address,
      });
      await refetch();
    },
    [owner, refetch, updateOwnerService],
  );

  return {
    owner,
    isLoading,
    isError,
    refetch,
    navigationItems,
    activeTab,
    handleTabChange,
    contactInformation,
    resumenInformation,
    historyInformation,
    documentsInformation,
    lastVisitInformation,
    historyPagination,
    documentsPagination,
    handleHistoryPageChange,
    handleDocumentsPageChange,
    handleUploadDocuments,
    handleDownloadDocument,
    handleDeleteDocument,
    handleEdit,
    handleToggleStatus,
    // Estados y handlers para edición
    isContactDialogOpen,
    setIsContactDialogOpen,
    handleOpenContactDialog,
    handleSaveContactInfo,
  };
}

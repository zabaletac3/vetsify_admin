"use client";
import { useParams, useRouter } from "next/navigation";
import { Pencil, Power, PowerOff, PawPrint, Calendar } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import LayoutTwo from "@/components/ui/layouts/base/LayoutTwo";
import HeaderDetailInformation from "@/components/ui/organisms/Headers/HeaderDetailInformation";
import ReviewNavigation from "@/components/ui/molecules/navigationMenu/ReviewNavigation";
import StructureInformationForm from "@/components/ui/organisms/Forms/StructureInformationForm";
import InfoCard from "@/components/ui/organisms/Cards/ReviewInfo/InfoCard";
import OwnerActivityLogs from "@/components/ui/organisms/DataTable/Owners/ActivityLogs/OwnerActivityLogs";
import OwnerDocuments from "@/components/ui/organisms/Information/Owners/OwnerDocuments";
import EditOwnerContactInformation from "@/components/ui/organisms/Dialogs/owners/EditOwnerContactInformation";
import { useOwnerInformationViewModel } from "./viewModel";
import { toast } from "sonner";

export default function OwnerInformationPage() {
  const params = useParams();
  const router = useRouter();
  const ownerId = params.id as string;

  const {
    owner,
    isLoading,
    isError,
    navigationItems,
    activeTab,
    handleTabChange,
    contactInformation,
    resumenInformation,
    lastVisitInformation,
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
    // Estados y handlers para edición
    isContactDialogOpen,
    setIsContactDialogOpen,
    handleOpenContactDialog,
    handleSaveContactInfo,
  } = useOwnerInformationViewModel(ownerId);

  if (isLoading) {
    return (
      <LayoutTwo
        headerTop={<Skeleton className="h-20 w-full" />}
        content={<Skeleton className="h-64 w-full" />}
      />
    );
  }

  if (isError || !owner) {
    return (
      <LayoutTwo
        headerTop={<h1 className="text-2xl font-bold">Error</h1>}
        content={
          <div className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground mb-4">
              No se pudo cargar la información
            </p>
            <Button onClick={() => router.back()}>Volver</Button>
          </div>
        }
      />
    );
  }

  const isActive = !owner.deleted_at;

  const renderTabContent = () => {
    switch (activeTab) {
      case "information":
        return (
          <StructureInformationForm
            SectionOne={
              <InfoCard
                mainTitle="Información de Contacto"
                items={contactInformation}
                showEditButton
                onEdit={handleOpenContactDialog}
              />
            }
            SectionTwo={
              lastVisitInformation.length > 0 ? (
                <InfoCard
                  mainTitle="Última Visita"
                  items={lastVisitInformation}
                />
              ) : undefined
            }
            SectionThree={
              <InfoCard mainTitle="Resumen" items={resumenInformation} />
            }
          />
        );

      case "history":
        return (
          <OwnerActivityLogs
            historyItems={historyInformation}
            currentPage={historyPagination.currentPage}
            totalItems={historyPagination.totalItems}
            totalPages={historyPagination.totalPages}
            pageSize={historyPagination.pageSize}
            onPageChange={handleHistoryPageChange}
          />
        );

      case "documents":
        return (
          <OwnerDocuments
            documents={documentsInformation}
            currentPage={documentsPagination.currentPage}
            totalItems={documentsPagination.totalItems}
            totalPages={documentsPagination.totalPages}
            pageSize={documentsPagination.pageSize}
            onPageChange={handleDocumentsPageChange}
            onUpload={handleUploadDocuments}
            onDownload={handleDownloadDocument}
            onDelete={handleDeleteDocument}
          />
        );

      default:
        return null;
    }
  };

  return (
    <LayoutTwo
      headerTop={
        <HeaderDetailInformation
          toBack="/admin/owners"
          image={{
            url: owner.avatar_url,
            text: owner.name?.charAt(0)?.toUpperCase() || "U",
          }}
          title="Información del Propietario"
          description={`ID: ${owner._id.slice(-8).toUpperCase()} • ${owner.name}`}
          badgeTitle={{
            variant: isActive ? "default" : "destructive",
            text: isActive ? "Activo" : "Inactivo",
          }}
          dataContent={[
            {
              dataButton: {
                label: "Crear mascota",
                icon: PawPrint,
                variant: "outline",
                onClick: () => toast("Funcionalidad en implementación"),
              },
            },
            {
              dataButton: {
                label: "Agendar cita",
                icon: Calendar,
                variant: "outline",
                onClick: () => toast("Funcionalidad en implementación"),
              },
            },
            {
              dataButton: {
                label: "Editar",
                icon: Pencil,
                variant: "outline",
                onClick: handleEdit,
              },
            },
            {
              dataButton: {
                label: isActive ? "Desactivar" : "Activar",
                icon: isActive ? PowerOff : Power,
                variant: isActive ? "destructive" : "default",
                onClick: handleToggleStatus,
              },
            },
          ]}
        />
      }
      headerBottom={
        <ReviewNavigation
          links={navigationItems}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          variant="local"
        />
      }
      content={
        <>
          {renderTabContent()}
          {/* Diálogos de edición */}
          <EditOwnerContactInformation
            open={isContactDialogOpen}
            onOpenChange={setIsContactDialogOpen}
            initialData={{
              email: owner?.email || "",
              phone: owner?.phone || "",
              address: owner?.address || "",
            }}
            onSave={handleSaveContactInfo}
          />
        </>
      }
    />
  );
}

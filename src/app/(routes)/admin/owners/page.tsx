"use client";

import LayoutTwo from "@/components/ui/layouts/base/LayoutTwo";
import Counters from "@/components/ui/organisms/Counters";
import ListOwners from "@/components/ui/organisms/DataTable/Owners/ListOwners";
import { useOwnersViewModel } from "./viewModel";

function OwnersPage() {
  const {
    owners,
    summaryCards,
    isLoadingOwners,
    handleSearch,
    handlePageChange,
    currentPage,
    pageSize,
    totalPages,
    handleDateRangeChange,
  } = useOwnersViewModel();

  return (
    <LayoutTwo
      headerTop={
        <div className="w-full">
          <h1 className="text-2xl font-bold text-foreground">Propietarios</h1>
          <p className="text-base text-muted-foreground">
            Gestiona los propietarios de mascotas registrados en el sistema.
          </p>
        </div>
      }
      headerBottom={
        <div className="flex w-full gap-4 flex-wrap">
          {summaryCards.map((counter, index) => (
            <Counters
              key={`counter-${index}`}
              title={counter.title}
              icon={counter.icon}
              value={counter.getValue}
              footer={counter.footer}
            />
          ))}
        </div>
      }
      content={
        <div className="w-full mt-6 mb-8">
          <ListOwners
            dataTable={owners}
            isLoading={isLoadingOwners}
            onSearch={handleSearch}
            onPageChange={handlePageChange}
            currentPage={currentPage}
            pageSize={pageSize}
            totalPages={totalPages}
            onDateRangeChange={handleDateRangeChange}
          />
        </div>
      }
    />
  );
}

export default OwnersPage;

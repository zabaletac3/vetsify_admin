"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreHorizontal,
  CalendarIcon,
  Ellipsis,
} from "lucide-react";

import { Button } from "@/components/ui/atoms/button";
import { Input } from "@/components/ui/atoms/input";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/atoms/table";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/atoms/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/atoms/popover";
import { Calendar } from "@/components/ui/atoms/calendar";
import NoResultTable from "@/components/ui/organisms/NoResult";
import { ListOwnerProps } from "@/core/services/owners/allOwners";
import { DateRange } from "react-day-picker";
import { DateTime } from "luxon";
import { es } from "date-fns/locale";

interface ListOwnersProps {
  dataTable: ListOwnerProps[];
  isLoading?: boolean;
  onSearch?: (searchTerm: string) => void;
  onPageChange?: (page: number) => void;
  currentPage?: number;
  pageSize?: number;
  totalPages?: number;
  onDateRangeChange?: (dateRange: {
    startDate?: string;
    endDate?: string;
  }) => void;
}

function ListOwners({
  dataTable,
  isLoading = false,
  onSearch,
  onPageChange,
  currentPage: externalCurrentPage,
  pageSize: externalPageSize,
  totalPages: externalTotalPages,
  onDateRangeChange,
}: ListOwnersProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  const currentPage = externalCurrentPage || 1;
  const pageSize = externalPageSize || 10;
  const totalPages = externalTotalPages || 1;

  const [filteredData, setFilteredData] = useState<ListOwnerProps[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [pageNumbers, setPageNumbers] = useState<number[]>([]);
  const [endPage, setEndPage] = useState(1);
  const [isOpenPopperCalendar, setIsOpenPopperCalendar] = useState(false);
  const [rangeDateFilter, setRangeDateFilter] = useState<DateRange | undefined>(
    undefined,
  );

  function renderDateSelected() {
    if (rangeDateFilter) {
      let date = "";
      if (rangeDateFilter.from) {
        date += DateTime.fromJSDate(rangeDateFilter.from).toFormat(
          "dd/MM/yyyy",
        );
      }
      if (rangeDateFilter.to) {
        date +=
          " - " +
          DateTime.fromJSDate(rangeDateFilter.to).toFormat("dd/MM/yyyy");
      }
      return date;
    }
    return "Seleccionar fecha";
  }

  useEffect(() => {
    if (onSearch) {
      onSearch(searchQuery);
      return;
    }

    const filtered = dataTable.filter((item) =>
      Object.values(item).some((value) =>
        String(value).toLowerCase().includes(searchQuery.toLowerCase()),
      ),
    );
    setFilteredData(filtered);
    setTotalRows(filtered.length);
  }, [searchQuery, dataTable, onSearch]);

  useEffect(() => {
    setFilteredData(dataTable);
    setTotalRows(dataTable.length);
  }, [dataTable]);

  useEffect(() => {
    let startPage = Math.max(1, currentPage - 1);
    const endPageCalc = Math.min(totalPages, startPage + 2);

    if (endPageCalc - startPage < 2) {
      startPage = Math.max(1, endPageCalc - 2);
    }

    const newPageNumbers = [];
    for (let i = startPage; i <= endPageCalc; i++) {
      newPageNumbers.push(i);
    }

    setPageNumbers(newPageNumbers);
    setEndPage(endPageCalc);
  }, [currentPage, totalPages]);

  return (
    <>
      <div className="flex items-center mb-6">
        <div className="w-full flex items-center justify-start gap-5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre, email, teléfono..."
              className="pl-10 w-[373px] text-sm text-muted-foreground"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Popover
            open={isOpenPopperCalendar}
            onOpenChange={setIsOpenPopperCalendar}
          >
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                id="date-picker"
                className="w-auto py-4 justify-between font-normal"
              >
                {renderDateSelected()}
                <CalendarIcon className="size-4 text-foreground" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-auto overflow-hidden p-0"
              align="start"
            >
              <Calendar
                mode="range"
                locale={es}
                selected={rangeDateFilter}
                onSelect={(range) => {
                  setRangeDateFilter(range);
                  setIsOpenPopperCalendar(false);

                  // Convertir fechas a formato ISO y notificar al padre
                  if (onDateRangeChange && range) {
                    const startDate = range.from
                      ? (DateTime.fromJSDate(range.from).toUTC().toISO() ??
                        undefined)
                      : undefined;
                    const endDate = range.to
                      ? (DateTime.fromJSDate(range.to).toUTC().toISO() ??
                        undefined)
                      : undefined;
                    onDateRangeChange({ startDate, endDate });
                  } else if (onDateRangeChange) {
                    onDateRangeChange({});
                  }
                }}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-md border border-border">
          <div className="p-8 text-center text-muted-foreground">
            Cargando propietarios...
          </div>
        </div>
      ) : dataTable.length > 0 ? (
        <>
          <div className="rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-28 text-sm font-medium text-muted-foreground px-4 py-3">
                    ID
                  </TableHead>
                  <TableHead className="w-40 text-sm font-medium text-muted-foreground px-4 py-3">
                    Nombre
                  </TableHead>
                  <TableHead className="w-48 text-sm font-medium text-muted-foreground px-4 py-3">
                    Email
                  </TableHead>
                  <TableHead className="w-32 text-sm font-medium text-muted-foreground px-4 py-3">
                    Teléfono
                  </TableHead>
                  <TableHead className="w-40 text-sm font-medium text-muted-foreground px-4 py-3">
                    Dirección
                  </TableHead>
                  <TableHead className="w-36 text-sm font-medium text-muted-foreground px-4 py-3">
                    Fecha de Registro
                  </TableHead>
                  <TableHead className="w-28 text-sm font-medium text-muted-foreground px-4 py-3">
                    Estado
                  </TableHead>
                  <TableHead className="w-[20px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.map((item) => {
                  const now = DateTime.now();
                  const createdAt = DateTime.fromISO(item.dateIso);
                  const isRecent = now.diff(createdAt, "minutes").minutes < 10;

                  return (
                    <TableRow
                      key={item.id}
                      className={
                        isRecent ? "bg-primary/5 dark:bg-primary/15" : ""
                      }
                    >
                      <TableCell className="w-28 text-sm text-foreground px-4 py-2">
                        {item.id}
                      </TableCell>
                      <TableCell className="w-40 text-sm font-medium text-foreground px-4 py-2">
                        {item.name}
                      </TableCell>
                      <TableCell className="w-48 text-sm text-foreground px-4 py-2">
                        {item.email}
                      </TableCell>
                      <TableCell className="w-32 text-sm text-foreground px-4 py-2">
                        {item.phone}
                      </TableCell>
                      <TableCell className="w-40 text-sm text-foreground px-4 py-2">
                        <span className="truncate block max-w-[150px]">
                          {item.address}
                        </span>
                      </TableCell>
                      <TableCell className="w-36 text-sm text-foreground px-4 py-2">
                        {item.date}
                      </TableCell>
                      <TableCell className="w-28 px-4 py-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className={item.statusConfig.className}
                        >
                          <item.statusConfig.icon className="size-4" />
                          {item.statusConfig.label}
                        </Button>
                      </TableCell>
                      <TableCell className="w-20 flex justify-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="p-2">
                              <span className="sr-only">Abrir menú</span>
                              <MoreHorizontal className="h-5 w-5 text-foreground" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="start"
                            className="min-w-[120px]"
                          >
                            <DropdownMenuItem
                              className="cursor-pointer text-foreground flex items-center gap-2 px-4 py-2"
                              onClick={() =>
                                router.push(
                                  `/admin/owners/${item._id}/information`,
                                )
                              }
                            >
                              <Eye className="w-4 h-4" />
                              <span>Ver más</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-muted-foreground">
              {totalRows === 0
                ? "0 filas."
                : `${(currentPage - 1) * pageSize + 1} - ${Math.min(currentPage * pageSize, totalRows)} de ${totalRows} fila(s) mostradas.`}
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                className="text-sm font-medium h-10 bg-transparent text-foreground border-none shadow-none"
                onClick={() => {
                  if (onPageChange) {
                    onPageChange(Math.max(currentPage - 1, 1));
                  }
                }}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Anterior
              </Button>
              {pageNumbers.map((i) => (
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  className={`w-10 h-10 text-sm font-medium bg-transparent text-foreground ${currentPage === i ? "" : "border-none shadow-none"}`}
                  onClick={() => {
                    if (onPageChange) {
                      onPageChange(i);
                    }
                  }}
                >
                  {i}
                </Button>
              ))}
              {endPage < totalPages && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-9 p-0 text-sm font-medium bg-transparent text-foreground border-none shadow-none"
                  onClick={() => {
                    if (onPageChange) {
                      onPageChange(endPage + 1);
                    }
                  }}
                >
                  <Ellipsis className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="text-sm font-medium h-10 bg-transparent text-foreground border-none shadow-none"
                onClick={() => {
                  if (onPageChange) {
                    onPageChange(Math.min(currentPage + 1, totalPages));
                  }
                }}
                disabled={currentPage === totalPages || totalPages === 0}
              >
                Siguiente
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <NoResultTable
          title="No se encontraron propietarios"
          description="Aún no tienes propietarios registrados o tu búsqueda no arrojó resultados."
        />
      )}
    </>
  );
}

export default ListOwners;

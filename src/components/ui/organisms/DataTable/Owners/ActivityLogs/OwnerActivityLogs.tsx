"use client";
import { useState, useMemo } from "react";
import { format } from "date-fns";
import { Input } from "@/components/ui/atoms/input";
import { Badge } from "@/components/ui/atoms/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/atoms/table";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/atoms/pagination";
import {
  Search,
  Pencil,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { OwnerHistoryItem } from "@/types/owner";

interface OwnerActivityLogsProps {
  historyItems: OwnerHistoryItem[];
  currentPage?: number;
  totalItems?: number;
  totalPages?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
}

type HistoryLogType = "edition" | "new" | "deletion";

interface ActivityLogTable {
  id: string;
  user: string;
  type: HistoryLogType;
  event: string;
  date: string;
  status: "success" | "error";
  details: string;
}

const activityTypeConfig: Record<
  HistoryLogType,
  {
    color: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
  }
> = {
  edition: { color: "text-blue-500", icon: Pencil, label: "Edición" },
  new: { color: "text-green-500", icon: Plus, label: "Nuevo" },
  deletion: { color: "text-red-500", icon: Trash2, label: "Eliminación" },
};

export default function OwnerActivityLogs({
  historyItems,
  currentPage = 1,
  totalItems: initialTotalItems,
  totalPages: initialTotalPages = 1,
  pageSize = 10,
  onPageChange,
}: OwnerActivityLogsProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const mappedData: ActivityLogTable[] = useMemo(() => {
    return historyItems.map((item, index) => {
      const types: HistoryLogType[] = ["edition", "new", "deletion"];
      const randomType = types[index % types.length];

      return {
        id: item.id,
        user: item.changedBy,
        type: randomType,
        event: `Cambio en ${item.field}`,
        date: item.changedAt,
        status: "success" as const,
        details: `${item.oldValue} → ${item.newValue}`,
      };
    });
  }, [historyItems]);

  const filteredData = useMemo(() => {
    if (!searchTerm) return mappedData;
    const term = searchTerm.toLowerCase();
    return mappedData.filter(
      (item) =>
        item.user.toLowerCase().includes(term) ||
        item.event.toLowerCase().includes(term) ||
        item.details.toLowerCase().includes(term),
    );
  }, [mappedData, searchTerm]);

  const totalItems = initialTotalItems ?? filteredData.length;
  const totalPages =
    initialTotalPages ?? Math.ceil(filteredData.length / pageSize);

  const paginatedData = useMemo(() => {
    if (initialTotalPages !== undefined) {
      return filteredData;
    }
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize, initialTotalPages]);

  const handlePageChange = (newPage: number) => {
    if (onPageChange) {
      onPageChange(newPage);
    }
  };

  const renderPagination = () => {
    const pages = [];
    const actualTotalPages = totalPages || 1;

    if (actualTotalPages <= 4) {
      for (let i = 1; i <= actualTotalPages; i++) {
        pages.push(
          <PaginationItem key={i}>
            <PaginationLink
              href="#"
              isActive={i === currentPage}
              onClick={(e) => {
                e.preventDefault();
                handlePageChange(i);
              }}
              className="cursor-pointer"
            >
              {i}
            </PaginationLink>
          </PaginationItem>,
        );
      }
    } else {
      if (currentPage <= 2) {
        for (let i = 1; i <= 3; i++) {
          pages.push(
            <PaginationItem key={i}>
              <PaginationLink
                href="#"
                isActive={i === currentPage}
                onClick={(e) => {
                  e.preventDefault();
                  handlePageChange(i);
                }}
                className="cursor-pointer"
              >
                {i}
              </PaginationLink>
            </PaginationItem>,
          );
        }
        pages.push(
          <PaginationItem key="ellipsis">
            <PaginationEllipsis className="text-foreground" />
          </PaginationItem>,
        );
        pages.push(
          <PaginationItem key={actualTotalPages}>
            <PaginationLink
              href="#"
              onClick={(e) => {
                e.preventDefault();
                handlePageChange(actualTotalPages);
              }}
              className="cursor-pointer"
            >
              {actualTotalPages}
            </PaginationLink>
          </PaginationItem>,
        );
      } else if (currentPage >= actualTotalPages - 1) {
        pages.push(
          <PaginationItem key={1}>
            <PaginationLink
              href="#"
              onClick={(e) => {
                e.preventDefault();
                handlePageChange(1);
              }}
              className="cursor-pointer"
            >
              1
            </PaginationLink>
          </PaginationItem>,
        );
        pages.push(
          <PaginationItem key="ellipsis">
            <PaginationEllipsis className="text-foreground" />
          </PaginationItem>,
        );
        for (let i = actualTotalPages - 2; i <= actualTotalPages; i++) {
          pages.push(
            <PaginationItem key={i}>
              <PaginationLink
                href="#"
                isActive={i === currentPage}
                onClick={(e) => {
                  e.preventDefault();
                  handlePageChange(i);
                }}
                className="cursor-pointer"
              >
                {i}
              </PaginationLink>
            </PaginationItem>,
          );
        }
      } else {
        pages.push(
          <PaginationItem key={1}>
            <PaginationLink
              href="#"
              onClick={(e) => {
                e.preventDefault();
                handlePageChange(1);
              }}
              className="cursor-pointer"
            >
              1
            </PaginationLink>
          </PaginationItem>,
        );
        pages.push(
          <PaginationItem key="ellipsis1">
            <PaginationEllipsis className="text-foreground" />
          </PaginationItem>,
        );
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(
            <PaginationItem key={i}>
              <PaginationLink
                href="#"
                isActive={i === currentPage}
                onClick={(e) => {
                  e.preventDefault();
                  handlePageChange(i);
                }}
                className="cursor-pointer"
              >
                {i}
              </PaginationLink>
            </PaginationItem>,
          );
        }
        pages.push(
          <PaginationItem key="ellipsis2">
            <PaginationEllipsis className="text-foreground" />
          </PaginationItem>,
        );
        pages.push(
          <PaginationItem key={actualTotalPages}>
            <PaginationLink
              href="#"
              onClick={(e) => {
                e.preventDefault();
                handlePageChange(actualTotalPages);
              }}
              className="cursor-pointer"
            >
              {actualTotalPages}
            </PaginationLink>
          </PaginationItem>,
        );
      }
    }

    return pages;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-card-foreground">
          Registro de Actividad
        </h2>
        <div className="relative w-full max-w-xs">
          <Search className="size-4 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar"
            className="pl-8 text-muted-foreground"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {paginatedData.length > 0 ? (
        <>
          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="h-12 px-2 xl:px-4 text-sm font-medium text-muted-foreground">
                    Usuario
                  </TableHead>
                  <TableHead className="h-12 px-2 xl:px-4 text-sm font-medium text-muted-foreground">
                    Tipo
                  </TableHead>
                  <TableHead className="h-12 px-2 xl:px-4 text-sm font-medium text-muted-foreground">
                    Evento
                  </TableHead>
                  <TableHead className="h-12 px-2 xl:px-4 text-sm font-medium text-muted-foreground">
                    Fecha
                  </TableHead>
                  <TableHead className="h-12 px-2 xl:px-4 text-sm font-medium text-muted-foreground">
                    Estado
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedData.map((item) => {
                  const {
                    color,
                    icon: Icon,
                    label,
                  } = activityTypeConfig[item.type];
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="px-2 xl:px-4">
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">
                            {item.user}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="px-2 xl:px-4">
                        <div className={`flex gap-2 ${color}`}>
                          <Icon className="size-4" />
                          <span className="text-sm font-medium">{label}</span>
                        </div>
                      </TableCell>
                      <TableCell className="px-2 xl:px-4 text-sm text-foreground max-w-56 xl:max-w-none truncate">
                        <div className="flex flex-col">
                          <span>{item.event}</span>
                          <span className="text-xs text-muted-foreground">
                            {item.details}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="px-2 xl:px-4 text-sm text-foreground">
                        {format(
                          new Date(item.date),
                          "d 'de' MMMM 'de' yyyy, HH:mm",
                        )}
                      </TableCell>
                      <TableCell className="px-2 xl:px-4">
                        {item.status === "success" ? (
                          <Badge
                            variant="outline"
                            className="bg-green-50 text-green-700 border-green-200"
                          >
                            <CheckCircle className="size-3 mr-1" />
                            Éxito
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="bg-red-50 text-red-700 border-red-200"
                          >
                            <XCircle className="size-3 mr-1" />
                            Error
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              {totalItems} registro(s) en total.
            </p>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentPage > 1) {
                        handlePageChange(currentPage - 1);
                      }
                    }}
                    className={
                      currentPage <= 1
                        ? "pointer-events-none opacity-50"
                        : "cursor-pointer"
                    }
                  />
                </PaginationItem>
                {renderPagination()}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentPage < totalPages) {
                        handlePageChange(currentPage + 1);
                      }
                    }}
                    className={
                      currentPage >= totalPages
                        ? "pointer-events-none opacity-50"
                        : "cursor-pointer"
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-12">
          <p className="text-muted-foreground">
            {searchTerm
              ? `No se encontraron resultados para "${searchTerm}"`
              : "No hay registros de actividad"}
          </p>
        </div>
      )}
    </div>
  );
}

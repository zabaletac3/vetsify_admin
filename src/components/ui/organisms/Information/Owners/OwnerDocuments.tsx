"use client";
import { useState, useMemo } from "react";
import { format } from "date-fns";
import {
  Search,
  Upload,
  FileText,
  Image,
  File,
  Download,
  Trash2,
} from "lucide-react";
import { Input } from "@/components/ui/atoms/input";
import { Button } from "@/components/ui/atoms/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/atoms/pagination";
import { OwnerDocument } from "@/types/owner";
import { toast } from "sonner";

interface OwnerDocumentsProps {
  documents: OwnerDocument[];
  currentPage?: number;
  totalItems?: number;
  totalPages?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  onUpload?: (files: File[]) => void;
  onDownload?: (document: OwnerDocument) => void;
  onDelete?: (document: OwnerDocument) => void;
}

export default function OwnerDocuments({
  documents,
  currentPage = 1,
  totalItems: initialTotalItems,
  totalPages: initialTotalPages = 1,
  pageSize = 10,
  onPageChange,
  onUpload,
  onDownload,
  onDelete,
}: OwnerDocumentsProps) {
  const [searchDocuments, setSearchDocuments] = useState("");

  const filteredDocuments = useMemo(() => {
    if (!searchDocuments) return documents;
    const term = searchDocuments.toLowerCase();
    return documents.filter((doc) => doc.name.toLowerCase().includes(term));
  }, [documents, searchDocuments]);

  const totalItems = initialTotalItems ?? filteredDocuments.length;
  const totalPages =
    initialTotalPages ?? Math.ceil(filteredDocuments.length / pageSize);

  const paginatedDocuments = useMemo(() => {
    if (initialTotalPages !== undefined) {
      return filteredDocuments;
    }
    const start = (currentPage - 1) * pageSize;
    return filteredDocuments.slice(start, start + pageSize);
  }, [filteredDocuments, currentPage, pageSize, initialTotalPages]);

  const handlePageChange = (newPage: number) => {
    if (onPageChange) {
      onPageChange(newPage);
    }
  };

  const handleUploadClick = () => {
    const input: HTMLInputElement = document.createElement("input");
    input.type = "file";
    input.accept = "application/pdf,image/*";
    input.multiple = true;
    input.onchange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      const files: FileList | null = target.files;
      if (files) {
        const fileArray = Array.from(files);
        if (onUpload) {
          onUpload(fileArray);
        } else {
          toast.success(
            `${fileArray.length} archivo(s) seleccionado(s) para subir`,
          );
        }
      }
    };
    input.click();
  };

  const handleDownload = (doc: OwnerDocument) => {
    if (onDownload) {
      onDownload(doc);
    } else {
      toast.success(`Descargando ${doc.name}`);
    }
  };

  const handleDelete = (doc: OwnerDocument) => {
    if (onDelete) {
      onDelete(doc);
    } else {
      toast.success(`Documento ${doc.name} eliminado`);
    }
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case "pdf":
        return (
          <FileText className="size-8 text-foreground" aria-hidden="true" />
        );
      case "image":
        // eslint-disable-next-line jsx-a11y/alt-text
        return <Image className="size-8 text-foreground" aria-hidden="true" />;
      default:
        return (
          <File className="size-8 text-muted-foreground" aria-hidden="true" />
        );
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-card-foreground">
          Documentos
        </h2>
        <div className="flex items-center gap-4">
          <div className="relative w-full max-w-xs">
            <Search className="size-4 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar"
              className="pl-8 text-muted-foreground"
              value={searchDocuments}
              onChange={(e) => setSearchDocuments(e.target.value)}
            />
          </div>
          <Button variant="outline" onClick={handleUploadClick}>
            Subir Documentos
            <Upload className="size-4" />
          </Button>
        </div>
      </div>

      {paginatedDocuments.length > 0 ? (
        <>
          <div className="flex flex-col gap-3">
            {paginatedDocuments.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {getFileIcon(doc.type)}
                  <div>
                    <p className="font-medium text-sm">{doc.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(
                        new Date(doc.uploadedAt),
                        "d 'de' MMMM 'de' yyyy",
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(doc.size)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Subido por: {doc.uploadedBy}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDownload(doc)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Download className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(doc)}
                      className="text-muted-foreground hover:text-red-500"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              {totalItems} documento(s) en total.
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
        <div className="flex flex-col items-center justify-center py-12 border rounded-lg">
          <FileText className="size-12 text-muted-foreground mb-4" />
          <p className="text-lg font-medium text-foreground">
            No hay documentos
          </p>
          <p className="text-sm text-muted-foreground mb-4">
            {searchDocuments
              ? `No se encontraron resultados para "${searchDocuments}"`
              : "No hay documentos para mostrar"}
          </p>
          <Button variant="outline" onClick={handleUploadClick}>
            <Upload className="size-4 mr-2" />
            Subir documento
          </Button>
        </div>
      )}
    </div>
  );
}

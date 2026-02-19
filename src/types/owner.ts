export interface Owner {
  _id: string;
  name: string;
  email: string;
  phone: string;
  password?: string;
  avatar_url?: string;
  address?: string;
  push_tokens?: PushToken[];
  tenant_ids?: string[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export interface PushToken {
  token: string;
  platform: "ios" | "android";
  active: boolean;
  updated_at: string;
}

export interface OwnerQueryParams {
  limit?: number;
  skip?: number;
  search?: string;
  startDate?: string;
  endDate?: string;
  tenantId?: string;
}

export interface OwnerApiResponse {
  data: {
    items: Owner[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  success: boolean;
  message?: string;
}

export interface OwnerSummary {
  total: number;
  active: number;
  newThisMonth: number;
  withPatients: number;
}

export interface OwnerSummaryResponse {
  data: OwnerSummary;
  success: boolean;
  message?: string;
}

export interface OwnerHistoryItem {
  id: string;
  field: string;
  oldValue: string;
  newValue: string;
  changedBy: string;
  changedAt: string;
}

export type DocumentType = "pdf" | "image" | "other";

export interface OwnerDocument {
  id: string;
  name: string;
  type: DocumentType;
  url: string;
  size: number;
  uploadedBy: string;
  uploadedAt: string;
}

export interface OwnerPatient {
  id: string;
  name: string;
  species: string;
  breed: string;
  avatar_url?: string;
}

export type VisitStatus = "completed" | "in_progress" | "cancelled";

export interface OwnerVisit {
  id: string;
  date: string;
  patientName: string;
  veterinarian: string;
  serviceType: string;
  status: VisitStatus;
}

export interface OwnerWithDetails extends Owner {
  history: OwnerHistoryItem[];
  documents: OwnerDocument[];
  patients: OwnerPatient[];
  lastVisit?: OwnerVisit;
}

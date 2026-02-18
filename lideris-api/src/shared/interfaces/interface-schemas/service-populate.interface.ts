import { Types } from 'mongoose';

export interface IMaterial {
  name: string;
  description: string;
  quantity?: number;
}

export interface IService {
  code?: string;
  cupsCode?: string;
  name: string;
  description?: string;
  categoryServiceId: Types.ObjectId;
  serviceType: string;
  specialityServiceId: Types.ObjectId;
  procedureType?: string;
  levelOfComplexity?: string;
  isBillable?: boolean;
  ivaExempt?: boolean;
  requiresDoctor?: boolean;
  isExternal?: boolean;
  applicableSex?: string;
  estimatedTime?: string;
  requirements?: string;
  checklists?: string[];
  includedMaterials?: IMaterial[];
  excludedMaterials?: IMaterial[];
  executionLocation?: string[];
  ageRangeApplicable?: {
    minAge: number;
    maxAge: number;
  };
  isSurgical?: boolean;
  anesthesiaRequired?: boolean;
  mipresRequired?: boolean;
  requiresConsent?: boolean;
  requiresScheduling?: boolean;
  serviceGroupingCode?: string;
  responsibleProfessionalType?: string[];
  companyId: Types.ObjectId;
  departmentId: Types.ObjectId;
  isMedicalProcedure?: boolean;
  isActive?: boolean;
  deletedAt?: Date;
}

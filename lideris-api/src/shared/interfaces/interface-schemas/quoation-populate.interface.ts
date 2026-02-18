import { ICompany } from './permissions-populate.interface';

export interface IQuotationPopulate {
  _id: string;
  companyId: ICompany;
  prePurchaseOrderId: IPrePurchaseOrderQuotation;
  serial: string;
  status: string;
  createdBy: IUserQuotation;
}

interface IPrePurchaseOrderQuotation {
  _id: string;
  serial: string;
  departmentId: string;
  areaId: string;
}

interface IUserQuotation {
  _id: string;
  fullName: string;
  email: string;
  username: string;
}

import { Types } from 'mongoose';

export interface AuditChange<T = Record<string, unknown>> {
  operationType: string;
  changeBy: {
    userId: string;
    userName: string;
    userRole: string;
  };
  affectedTime: string;
  documentKey: Types.ObjectId;
  oldData: string | T;
  newData: T | null;
  removeData: (T | string)[];
  truncateData: (T | string)[];
}

export interface FormattedHistoryUserLogAudit {
  [key: string]: {
    changes: AuditChange[];
  };
}

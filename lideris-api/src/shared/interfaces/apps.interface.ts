export interface AppResponse {
  companyId: string;
  appName: string;
  parents: ParentResponse[];
}

export interface ParentResponse {
  name: string;
  can: string[];
}

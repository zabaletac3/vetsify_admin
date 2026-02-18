export interface IPermissionsUserPopulate {
  _id: string;
  fullName: string;
  email: string;
  username: string;
  countExceptions: number;
  permissionsPopulated: [
    {
      _id: string;
      companyId: string;
      action: string;
      description: string;
      createdAt: Date;
      updatedAt: Date;
      __v: number;
      parentId: string;
    },
  ];
  position: {
    _id: string;
    name: string;
    description: string;
    departmentId: string;
    companyId: string;
    department: {
      _id: string;
      name: string;
      description: string;
      companyId: string;
      positions: [string];
      createdAt: Date;
      updatedAt: Date;
      __v: number;
    };
    createdAt: Date;
    updatedAt: Date;
  };
}

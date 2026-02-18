export interface IUserPermissionsPopulated {
  _id: string;
  name: string;
  lastName: string;
  fullName: string;
  email: string;
  username: string;
  profileImages?: string[];
  permissions: [
    {
      _id: string;
      companyId: string;
      parentId: {
        _id: string;
        name: string;
        app: {
          _id: string;
          name: string;
        };
      };
    },
  ];
}

export interface AccessGroup {
  id: number;
  name: string;
  description: string;
}

export interface SystemUser {
  id: number;
  username: string;
  active: boolean;
  accessGroups: AccessGroup[];
  employeeId?: number | null;
  employeeName?: string | null;
}

export interface CreateUserDTO {
  login: string;
  email: string;
  groupIds: number[];
  employeeId?: number | null;
}

export interface UpdateUserDTO {
  active?: boolean;
  groupIds?: number[];
  employeeId?: number | null;
  unlinkEmployee?: boolean;
}

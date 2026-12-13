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
  password: string;
  groupIds: number[];
  employeeId?: number | null;
}

export interface UpdateUserDTO {
  login?: string;
  password?: string;
  active?: boolean;
  groupIds?: number[];
  employeeId?: number | null;
  unlinkEmployee?: boolean;
}

export interface CreateAccessGroupDTO {
  name: string;
  description: string;
}

export interface UpdateAccessGroupDTO {
  name?: string;
  description?: string;
}

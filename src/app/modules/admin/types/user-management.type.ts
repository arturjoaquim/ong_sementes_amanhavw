import { PolicyItem } from '../../../core/services/auth.service';

export interface AccessGroup {
  id: number;
  name: string;
  description: string;
  policies?: PolicyItem[];
}

export interface SystemUser {
  id: number;
  username: string;
  active: boolean;
  accessGroups: AccessGroup[];
  policies?: string[];
  employeeId?: number | null;
  employeeName?: string | null;
}

export interface CreateUserDTO {
  login: string;
  email: string;
  groupIds: number[];
}

export interface UpdateUserDTO {
  active?: boolean;
  groupIds?: number[];
}

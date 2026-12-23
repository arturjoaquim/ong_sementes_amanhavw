import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ROLES } from '../constants/roles';

export interface PolicyItem {
  id: number;
  name: string;
  description?: string;
}

export interface AccessGroup {
  id: number;
  name: string;
  description?: string;
  policies?: PolicyItem[];
}

export interface User {
  id: number;
  username: string;
  email?: string;
  active?: boolean;
  role?: 'admin' | 'user';
  accessGroups?: AccessGroup[];
  policies?: string[];
  employeeId?: number | null;
  employeeName?: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private authUrl = `${environment.apiUrl}/auth`;

  private currentUser = signal<User | null>(null);

  getUser() {
    return this.currentUser();
  }

  isAdmin(): boolean {
    return this.hasAnyRole(ROLES.GERENCIAR_USUARIOS);
  }

  hasRole(role: string): boolean {
    return this.hasAnyRole(role);
  }

  hasAnyRole(...roles: string[]): boolean {
    const user = this.currentUser();
    if (!user) return false;

    if (user.policies && user.policies.length > 0) {
      const userPolicies = new Set(user.policies.map((p) => p.toUpperCase()));
      return roles.some((role) => userPolicies.has(role.toUpperCase()));
    }

    if (!user.accessGroups || user.accessGroups.length === 0) return false;

    const userRoles = new Set(
      user.accessGroups.map((g) => g.name?.toUpperCase()).filter(Boolean),
    );
    return roles.some((role) => userRoles.has(role.toUpperCase()));
  }

  getDefaultRoute(): string {
    if (this.hasAnyRole(ROLES.VISUALIZAR_DASHBOARD)) return '/dashboard';
    if (this.hasAnyRole(ROLES.VISUALIZAR_ALUNOS)) return '/students';
    if (
      this.hasAnyRole(
        ROLES.VISUALIZAR_OFICINAS,
        ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS,
        ROLES.REGISTRAR_PRESENCAS,
        ROLES.REGISTRAR_PRESENCAS_SESSOES_PROPRIAS,
      )
    )
      return '/workshops';
    if (this.hasAnyRole(ROLES.VISUALIZAR_FUNCIONARIOS)) return '/employees';
    if (this.hasAnyRole(ROLES.VISUALIZAR_RELATORIOS)) return '/reports';
    if (this.hasAnyRole(ROLES.VISUALIZAR_USUARIOS, ROLES.GERENCIAR_USUARIOS)) return '/users';
    return '/dashboard';
  }

  /**
   * Verifica a sessão ativa no backend com o cookie de sessão.
   */
  checkSession(): Observable<User | null> {
    const user = this.currentUser();
    if (user) {
      return of(user);
    }

    return this.http
      .get<User>(`${this.authUrl}/me`, { withCredentials: true })
      .pipe(
        tap((userResponse) => {
          this.currentUser.set(userResponse);
        }),
        catchError(() => {
          this.currentUser.set(null);
          return of(null);
        }),
      );
  }

  /**
   * Realiza o login no backend via Session.
   * O backend deve setar o cookie de sessão na resposta.
   * É fundamental usar { withCredentials: true } para que o cookie seja salvo.
   */
  login(username: string, password: string): Observable<User> {
    return this.http
      .post<User>(
        `${this.authUrl}/login`,
        { login: username, password },
        { withCredentials: true },
      )
      .pipe(
        tap((userResponse) => {
          this.currentUser.set({
            ...userResponse,
            username,
          });
        }),
      );
  }

  /**
   * Realiza o logout no backend, invalidando a sessão.
   */
  logout(): Observable<void> {
    return this.http
      .post<void>(`${this.authUrl}/logout`, {}, { withCredentials: true })
      .pipe(
        tap(() => {
          this.currentUser.set(null);
        }),
      );
  }

  forgotPassword(loginOrEmail: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.authUrl}/forgot-password`,
      { loginOrEmail },
    );
  }

  resetPassword(token: string, newPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.authUrl}/reset-password`,
      { token, newPassword },
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.authUrl}/change-password`,
      { currentPassword, newPassword },
      { withCredentials: true },
    );
  }
}

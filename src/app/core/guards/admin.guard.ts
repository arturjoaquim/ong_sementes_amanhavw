import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.getUser()) {
    return authService.isAdmin() ? true : router.createUrlTree([authService.getDefaultRoute()]);
  }

  return authService.checkSession().pipe(
    map((user) => {
      if (user && authService.isAdmin()) {
        return true;
      }
      return router.createUrlTree([user ? authService.getDefaultRoute() : '/login']);
    }),
  );
};

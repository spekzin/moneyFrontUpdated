import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);
  const isBrowser = isPlatformBrowser(platformId);

  const estaAutenticado = isBrowser && authService.estaAutenticado();

  if (state.url === '/login') {
    return estaAutenticado ? router.parseUrl('/dashboard') : true;
  }

  return estaAutenticado ? true : router.parseUrl('/login');
};

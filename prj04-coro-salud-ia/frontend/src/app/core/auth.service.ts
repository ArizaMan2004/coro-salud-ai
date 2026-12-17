import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import type { LoginResponse, Role, User } from './api.models';
import { environment } from '../../environments/environment';

const STORAGE_KEY = 'coro-salud.session';

interface Session {
  token: string;
  user: User;
}

/**
 * Sesión del personal autorizado. Se guarda en sessionStorage (se borra al
 * cerrar la pestaña). Los ciudadanos nunca inician sesión.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly session = signal<Session | null>(this.restore());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly token = computed(() => this.session()?.token ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);

  hasRole(...roles: Role[]): boolean {
    const role = this.user()?.role;
    return role !== undefined && roles.includes(role);
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.api.login(email, password).pipe(
      tap((res) => {
        this.session.set(res);
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(res));
      }),
    );
  }

  logout(): void {
    this.session.set(null);
    sessionStorage.removeItem(STORAGE_KEY);
  }

  private restore(): Session | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      return null;
    }
  }
}

/** Añade el token a las peticiones /api y cierra la sesión si el servidor la rechaza. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const request = token && req.url.startsWith(environment.apiUrl) ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(request).pipe(
    tap({
      error: (err: { status?: number }) => {
        if (err?.status === 401 && token && !req.url.endsWith('/auth/login')) auth.logout();
      },
    }),
  );
};

/** Exige sesión; si no hay, redirige a la consola de acceso. */
export const staffGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? true : inject(Router).createUrlTree(['/gestion/acceso']);
};

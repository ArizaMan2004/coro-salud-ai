import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthService, authInterceptor } from './auth.service';
import { environment } from '../../environments/environment';

const user = { id: 'u1', fullName: 'Coordinación', email: 'coord@coro-salud.local', role: 'coordinador_ambulatorio', ambulatoryId: 'a1', status: true };

describe('AuthService e interceptor JWT', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  let client: HttpClient;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
  });

  afterEach(() => http.verify());

  const login = () => {
    auth.login('coord@coro-salud.local', 'ClaveSegura2027').subscribe();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush({ ok: true, data: { token: 'jwt-de-prueba', user } });
  };

  it('inicia sesión, guarda la sesión en sessionStorage y expone el rol', () => {
    login();
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.hasRole('coordinador_ambulatorio')).toBe(true);
    expect(auth.hasRole('admin')).toBe(false);
    expect(sessionStorage.getItem('coro-salud.session')).toContain('jwt-de-prueba');
  });

  it('agrega el token solo a las peticiones de la API', () => {
    login();
    client.get(`${environment.apiUrl}/auth/me`).subscribe();
    client.get('https://tile.openstreetmap.org/1/1/1.png').subscribe();
    expect(http.expectOne(`${environment.apiUrl}/auth/me`).request.headers.get('Authorization')).toBe('Bearer jwt-de-prueba');
    expect(http.expectOne('https://tile.openstreetmap.org/1/1/1.png').request.headers.has('Authorization')).toBe(false);
  });

  it('cierra la sesión si la API responde 401 (token vencido)', () => {
    login();
    client.get(`${environment.apiUrl}/users`).subscribe({ error: () => undefined });
    http.expectOne(`${environment.apiUrl}/users`).flush({ ok: false, message: 'Sesión vencida', code: 'NO_AUTENTICADO' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBe(false);
    expect(sessionStorage.getItem('coro-salud.session')).toBeNull();
  });
});

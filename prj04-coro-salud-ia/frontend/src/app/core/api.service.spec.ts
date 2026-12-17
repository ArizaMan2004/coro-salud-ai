import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ApiService, humanError } from './api.service';
import { environment } from '../../environments/environment';

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('usa la URL base de environment y entrega solo `data`', () => {
    let result: unknown;
    api.dispatch({ message: 'tengo fiebre' }).subscribe((r) => (result = r));
    const req = http.expectOne(`${environment.apiUrl}/ai/dispatch`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ message: 'tengo fiebre' });
    req.flush({ ok: true, data: { intent: 'ORIENTACION_SINTOMAS', message: 'Acude al ambulatorio.' } });
    expect(result).toEqual({ intent: 'ORIENTACION_SINTOMAS', message: 'Acude al ambulatorio.' });
  });

  it('envía los filtros como parámetros de consulta y omite los vacíos', () => {
    api.ambulatories({ parish: 'SANTA_ANA', specialty: undefined } as never).subscribe();
    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/ambulatories`);
    expect(req.request.params.get('parish')).toBe('SANTA_ANA');
    expect(req.request.params.has('specialty')).toBe(false);
    req.flush({ ok: true, data: [] });
  });
});

describe('humanError: errores legibles para la persona', () => {
  it('usa el formato oficial { message, code } con sugerencia y detalles', () => {
    const err = new HttpErrorResponse({
      status: 400,
      error: {
        ok: false,
        message: 'Algunos datos enviados no son válidos.',
        code: 'SOLICITUD_INVALIDA',
        suggestion: 'Revisa los campos marcados.',
        details: [{ field: 'lat', message: 'Fuera del área de servicio' }],
      },
    });
    expect(humanError(err)).toEqual({
      message: 'Algunos datos enviados no son válidos.',
      suggestion: 'Revisa los campos marcados.',
      details: ['Fuera del área de servicio'],
    });
  });

  it('sin conexión: explica qué pasó y recuerda los números de emergencia', () => {
    const e = humanError(new HttpErrorResponse({ status: 0 }));
    expect(e.message).toMatch(/conexión/i);
    expect(e.suggestion).toMatch(/911/);
  });

  it('error 500 sin cuerpo: mensaje genérico, sin detalles técnicos', () => {
    const e = humanError(new HttpErrorResponse({ status: 500, error: 'stack trace interno' }));
    expect(e.message).toBe('El servidor tuvo un problema inesperado.');
    expect(JSON.stringify(e)).not.toContain('stack');
  });
});

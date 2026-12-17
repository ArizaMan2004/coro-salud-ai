import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HealthGuidePage } from './health-guide.page';
import { ApiService } from '../../core/api.service';
import type { DispatchResponse } from '../../core/api.models';

describe('Orientador (HealthGuidePage)', () => {
  let responses: Subject<DispatchResponse>;
  const api = { safety: vi.fn(() => of(null)), dispatch: vi.fn() };

  beforeEach(async () => {
    responses = new Subject<DispatchResponse>();
    api.dispatch.mockReset().mockReturnValue(responses);
    await TestBed.configureTestingModule({
      imports: [HealthGuidePage],
      providers: [provideRouter([]), { provide: ApiService, useValue: api }],
    }).compileComponents();
  });

  const render = async () => {
    const fixture = TestBed.createComponent(HealthGuidePage);
    await fixture.whenStable();
    return fixture;
  };

  const type = (el: HTMLElement, text: string) => {
    const box = el.querySelector<HTMLTextAreaElement>('#msg')!;
    box.value = text;
    box.dispatchEvent(new Event('input'));
    return box;
  };

  it('el botón Enviar está deshabilitado mientras no hay texto', async () => {
    const fixture = await render();
    const send = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    type(fixture.nativeElement, 'tengo fiebre');
    await fixture.whenStable();
    expect(send.disabled).toBe(false);
  });

  it('al enviar con Enter limpia el cuadro aunque Angular no haya repintado (sin pegar mensajes)', async () => {
    const fixture = await render();
    const box = type(fixture.nativeElement, 'cuándo debo vacunar a mi bebé');
    // Enter inmediatamente después de escribir, antes de cualquier repintado.
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(box.value).toBe('');
    expect(api.dispatch).toHaveBeenCalledWith(expect.objectContaining({ message: 'cuándo debo vacunar a mi bebé' }));
  });

  it('no permite doble envío mientras espera la respuesta', async () => {
    const fixture = await render();
    const form = fixture.nativeElement.querySelector('form.chat-input') as HTMLFormElement;
    type(fixture.nativeElement, 'tengo tos');
    form.dispatchEvent(new Event('submit'));
    type(fixture.nativeElement, 'tengo tos otra vez');
    form.dispatchEvent(new Event('submit'));
    expect(api.dispatch).toHaveBeenCalledTimes(1);
  });

  it('muestra la orientación con su descargo al llegar la respuesta', async () => {
    const fixture = await render();
    const form = fixture.nativeElement.querySelector('form.chat-input') as HTMLFormElement;
    type(fixture.nativeElement, 'qué debo comer en el embarazo');
    form.dispatchEvent(new Event('submit'));
    responses.next({
      intent: 'ORIENTACION_SINTOMAS',
      message: 'En el embarazo conviene comer variado.',
      redFlag: false,
      redFlags: [],
      recommendedCenters: [],
      supplies: [],
      sources: [{ title: 'Alimentación y cuidados durante el embarazo', source: 'OPS', isDemo: true }],
      needsLocation: false,
      alert: null,
      disclaimer: 'No diagnosticamos ni recetamos medicamentos.',
      mode: 'local',
    } as unknown as DispatchResponse);
    await fixture.whenStable();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('En el embarazo conviene comer variado.');
    expect(text).toContain('No diagnosticamos ni recetamos medicamentos.');
  });

  it('si la API falla, muestra qué pasó y qué hacer', async () => {
    const failing = new Subject<DispatchResponse>();
    api.dispatch.mockReturnValue(failing);
    const fixture = await render();
    const form = fixture.nativeElement.querySelector('form.chat-input') as HTMLFormElement;
    type(fixture.nativeElement, 'tengo dolor de estómago');
    form.dispatchEvent(new Event('submit'));
    failing.error(new HttpErrorResponse({ status: 0 }));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toMatch(/No hay conexión con el servidor/);
  });
});

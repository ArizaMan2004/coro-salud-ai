import { describe, expect, it } from 'vitest';
import { STOCK_BADGE, STOCK_LABEL, entries, formatDistance, isoToVetInput, vetInputToIso } from './labels';

describe('labels: hora de Venezuela (UTC−4) en formularios', () => {
  it('interpreta un datetime-local como hora de Venezuela, sin importar el dispositivo', () => {
    expect(vetInputToIso('2027-01-20T08:00')).toBe('2027-01-20T12:00:00.000Z');
  });

  it('muestra un ISO en hora de Venezuela', () => {
    expect(isoToVetInput('2027-01-20T12:00:00.000Z')).toBe('2027-01-20T08:00');
  });

  it('ida y vuelta sin desfase (cruce de medianoche incluido)', () => {
    for (const value of ['2027-01-20T08:00', '2027-01-20T23:30', '2027-01-01T00:15']) {
      expect(isoToVetInput(vetInputToIso(value))).toBe(value);
    }
  });
});

describe('labels: textos para la persona', () => {
  it('formatea distancias en metros o kilómetros', () => {
    expect(formatDistance(350.4)).toBe('350 m');
    expect(formatDistance(1234)).toBe('1.2 km');
    expect(formatDistance(undefined)).toBe('');
  });

  it('cada estado de inventario tiene etiqueta y estilo', () => {
    for (const [state] of entries(STOCK_LABEL)) {
      expect(STOCK_LABEL[state]).toBeTruthy();
      expect(STOCK_BADGE[state]).toBeTruthy();
    }
  });
});

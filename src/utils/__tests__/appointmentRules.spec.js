import { describe, it, expect, vi } from 'vitest';
import {
  toISODate,
  isPastDate,
  isBusinessHour,
  formatDateBR,
  validateAppointment,
} from '../appointmentRules';

/**
 * DUBLÊS DE TESTE USADOS NESTE ARQUIVO
 *  - STUB : fixedClock  -> relógio com resposta fixa (torna o teste determinístico)
 *  - DUMMY: dummyClock  -> objeto passado só para preencher parâmetro; se for usado, o teste falha
 *  - SPY  : vi.fn() envolvendo a função de conflito -> verifica COMO foi chamada
 *  - MOCK : hasConflict mockReturnValue(true) com expectativa de chamada
 */
const fixedClock = () => new Date(2026, 11, 5, 10, 0, 0); // 05/12/2026 (stub)
const dummyClock = () => {
  throw new Error('dummy: o relógio não deveria ser consultado');
};

const validForm = { petId: '1', service: 'Banho', date: '2026-12-10', time: '10:00' };

describe('toISODate / formatDateBR', () => {
  it('formata Date local como YYYY-MM-DD', () => {
    expect(toISODate(new Date(2026, 0, 9))).toBe('2026-01-09');
  });
  it('converte YYYY-MM-DD para DD/MM/YYYY', () => {
    expect(formatDateBR('2026-12-05')).toBe('05/12/2026');
  });
});

describe('isPastDate (com stub de relógio)', () => {
  it('data anterior a hoje é passada', () => {
    expect(isPastDate('2026-12-04', fixedClock)).toBe(true);
  });
  it('hoje NÃO é data passada', () => {
    expect(isPastDate('2026-12-05', fixedClock)).toBe(false);
  });
  it('data futura não é passada', () => {
    expect(isPastDate('2027-01-01', fixedClock)).toBe(false);
  });
});

describe('isBusinessHour', () => {
  it.each([
    ['08:00', true],
    ['17:59', true],
    ['18:00', false],
    ['07:59', false],
    ['abc', false],
    ['', false],
  ])('%s => %s', (time, expected) => {
    expect(isBusinessHour(time)).toBe(expected);
  });
});

describe('validateAppointment', () => {
  it('campos vazios: devolve erros sem consultar relógio (dummy) nem conflito', () => {
    const hasConflict = vi.fn(); // spy
    const r = validateAppointment({}, [], { clock: dummyClock, hasConflict });
    expect(r.valid).toBe(false);
    expect(Object.keys(r.errors)).toEqual(['petId', 'service', 'date', 'time']);
    expect(hasConflict).not.toHaveBeenCalled();
  });

  it('data passada é rejeitada', () => {
    const r = validateAppointment({ ...validForm, date: '2026-12-01' }, [], {
      clock: fixedClock,
      hasConflict: () => false,
    });
    expect(r.valid).toBe(false);
    expect(r.errors.date).toMatch(/passada/);
  });

  it('horário fora do expediente é rejeitado', () => {
    const r = validateAppointment({ ...validForm, time: '22:00' }, [], {
      clock: fixedClock,
      hasConflict: () => false,
    });
    expect(r.errors.time).toMatch(/fora do expediente/);
  });

  it('agendamento válido passa e o spy registra a chamada correta', () => {
    const existing = [{ date: '2026-12-11', time: '09:00' }];
    const hasConflict = vi.fn().mockReturnValue(false); // spy/stub
    const r = validateAppointment(validForm, existing, { clock: fixedClock, hasConflict });
    expect(r.valid).toBe(true);
    expect(hasConflict).toHaveBeenCalledTimes(1);
    expect(hasConflict).toHaveBeenCalledWith(existing, '2026-12-10', '10:00');
  });

  it('conflito detectado pelo mock gera erro de conflito', () => {
    const hasConflict = vi.fn().mockReturnValue(true); // mock com expectativa
    const r = validateAppointment(validForm, [], { clock: fixedClock, hasConflict });
    expect(r.valid).toBe(false);
    expect(r.errors.conflict).toContain('Conflito');
    expect(hasConflict).toHaveBeenCalledOnce();
  });

  it('usa a função real de conflito por padrão (sem dublê)', () => {
    const existing = [{ date: '2026-12-10', time: '10:00' }];
    const r = validateAppointment(validForm, existing, { clock: fixedClock });
    expect(r.errors.conflict).toBeDefined();
  });
});

import { describe, it, expect } from 'vitest';
import { validateLogin, validateRegister, hasAppointmentConflict } from '../validators';

describe('validateLogin', () => {
  it('é válido com e-mail e senha >= 6', () => {
    const r = validateLogin('admin@teste.com', '123456');
    expect(r.valid).toBe(true);
    expect(r.errors).toEqual({});
  });
  it('invalida e-mail vazio', () => {
    const r = validateLogin('', '123456');
    expect(r.valid).toBe(false);
    expect(r.errors.email).toBe('E-mail é obrigatório');
  });
  it('invalida e-mail mal formado', () => {
    const r = validateLogin('nãoéemail', '123456');
    expect(r.valid).toBe(false);
    expect(r.errors.email).toBe('E-mail inválido');
  });
  it('invalida senha curta', () => {
    const r = validateLogin('a@b.com', '123');
    expect(r.valid).toBe(false);
    expect(r.errors.password).toBe('A senha deve ter pelo menos 6 caracteres');
  });
});

describe('validateRegister', () => {
  it('é válido com todos os campos preenchidos', () => {
    const r = validateRegister('João', 'joao@teste.com', '123456');
    expect(r.valid).toBe(true);
    expect(r.errors).toEqual({});
  });
  it('invalida nome vazio', () => {
    const r = validateRegister('', 'a@b.com', '123456');
    expect(r.valid).toBe(false);
    expect(r.errors.name).toBe('Nome é obrigatório');
  });
  it('invalida senha curta no cadastro', () => {
    const r = validateRegister('João', 'a@b.com', '123');
    expect(r.valid).toBe(false);
    expect(r.errors.password).toBe('A senha deve ter pelo menos 6 caracteres');
  });
});

describe('hasAppointmentConflict', () => {
  const appts = [{ date: '2026-01-10', time: '10:00' }];
  it('detecta conflito na mesma data e horário', () => {
    expect(hasAppointmentConflict(appts, '2026-01-10', '10:00')).toBe(true);
  });
  it('não detecta conflito em data diferente', () => {
    expect(hasAppointmentConflict(appts, '2026-01-11', '10:00')).toBe(false);
  });
  it('não detecta conflito em horário diferente', () => {
    expect(hasAppointmentConflict(appts, '2026-01-10', '11:00')).toBe(false);
  });
  it('não detecta conflito em lista vazia', () => {
    expect(hasAppointmentConflict([], '2026-01-10', '10:00')).toBe(false);
  });
});

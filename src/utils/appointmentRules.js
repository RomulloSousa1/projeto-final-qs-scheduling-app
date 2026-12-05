import { hasAppointmentConflict } from './validators';

export const BUSINESS_START = '08:00';
export const BUSINESS_END = '18:00';

/** Converte um Date para 'YYYY-MM-DD' no fuso local. */
export function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** true se a data (YYYY-MM-DD) é anterior a "hoje". O relógio é injetável. */
export function isPastDate(date, clock = () => new Date()) {
  return date < toISODate(clock());
}

/** Horário de funcionamento: 08:00 (inclusive) até 18:00 (exclusive). */
export function isBusinessHour(time) {
  if (!/^\d{2}:\d{2}$/.test(time || '')) return false;
  return time >= BUSINESS_START && time < BUSINESS_END;
}

/** 'YYYY-MM-DD' -> 'DD/MM/YYYY'. */
export function formatDateBR(date) {
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

/**
 * Valida um agendamento. Dependências injetáveis (para dublês nos testes):
 *  - clock: função que devolve a data atual
 *  - hasConflict: função (lista, data, hora) => boolean
 */
export function validateAppointment(
  form,
  existing,
  { clock = () => new Date(), hasConflict = hasAppointmentConflict } = {},
) {
  const errors = {};
  if (!form.petId) errors.petId = 'Selecione um pet';
  if (!form.service) errors.service = 'Selecione um serviço';
  if (!form.date) errors.date = 'Data é obrigatória';
  if (!form.time) errors.time = 'Horário é obrigatório';
  if (Object.keys(errors).length) return { errors, valid: false };

  if (isPastDate(form.date, clock)) errors.date = 'Não é possível agendar em data passada';
  if (!isBusinessHour(form.time)) {
    errors.time = `Horário fora do expediente (${BUSINESS_START}–${BUSINESS_END})`;
  }
  if (!errors.date && !errors.time && hasConflict(existing, form.date, form.time)) {
    errors.conflict = 'Conflito: já existe um agendamento para esta data e horário.';
  }
  return { errors, valid: Object.keys(errors).length === 0 };
}

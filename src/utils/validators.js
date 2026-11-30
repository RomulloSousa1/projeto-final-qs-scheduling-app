export function validateLogin(email, password) {
  const errors = {};
  if (!email) errors.email = 'E-mail é obrigatório';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'E-mail inválido';
  }
  if (!password) errors.password = 'Senha é obrigatória';
  else if (password.length < 6) {
    errors.password = 'A senha deve ter pelo menos 6 caracteres';
  }
  return { errors, valid: Object.keys(errors).length === 0 };
}

export function validateRegister(name, email, password) {
  const errors = {};
  if (!name) errors.name = 'Nome é obrigatório';
  if (!email) errors.email = 'E-mail é obrigatório';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'E-mail inválido';
  }
  if (!password) errors.password = 'Senha é obrigatória';
  else if (password.length < 6) {
    errors.password = 'A senha deve ter pelo menos 6 caracteres';
  }
  return { errors, valid: Object.keys(errors).length === 0 };
}

export function hasAppointmentConflict(appointments, date, time) {
  return appointments.some(
    (a) => a.date === date && a.time === time
  );
}

import { expect } from '@playwright/test';

/** Data 'YYYY-MM-DD' no dia informado do MÊS CORRENTE (o calendário abre no mês atual). */
export function dateInCurrentMonth(day = 20) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-${String(day).padStart(2, '0')}`;
}

/** Sufixo único por execução para evitar colisões entre testes/execuções. */
export const uid = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

/** Horário aleatório (08:00–17:59) para evitar conflito entre execuções no mesmo banco. */
export function randomTime() {
  const h = String(8 + Math.floor(Math.random() * 10)).padStart(2, '0');
  const mi = String(Math.floor(Math.random() * 60)).padStart(2, '0');
  return `${h}:${mi}`;
}

export async function loginAsAdmin(page) {
  await page.goto('/login');
  await page.getByTestId('input-login-email').fill('admin@teste.com');
  await page.getByTestId('input-login-password').fill('123456');
  await page.getByTestId('btn-login').click();
  await expect(page).toHaveURL('/pets');
}

export async function createPet(page, name, species = 'Cão') {
  await page.getByTestId('input-pet-name').fill(name);
  await page.getByTestId('input-pet-species').selectOption(species);
  await page.getByTestId('btn-save-pet').click();
  await expect(page.getByTestId('pets-list')).toContainText(name);
}

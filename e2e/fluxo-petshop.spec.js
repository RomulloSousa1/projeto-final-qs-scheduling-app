import { test, expect } from '@playwright/test';

test('fluxo completo: login -> cadastrar pet -> agendar -> verificar no calendário', async ({ page }) => {
  // --- 1. Login ---
  await page.goto('/login');
  await expect(page.getByTestId('card-auth')).toBeVisible();

  await page.getByTestId('input-login-email').fill('admin@teste.com');
  await page.getByTestId('input-login-password').fill('123456');
  await page.getByTestId('btn-login').click();

  // redirecionado para /pets após login
  await expect(page).toHaveURL('/pets');

  // --- 2. Cadastrar Pet ---
  await page.getByTestId('input-pet-name').fill('Mia');
  await page.getByTestId('input-pet-species').selectOption('Gato');
  await page.getByTestId('input-pet-breed').fill('Siamês');
  await page.getByTestId('input-pet-age').fill('2');
  await page.getByTestId('btn-save-pet').click();

  // pet aparece na lista em tempo real
  await expect(page.getByTestId('pets-list')).toContainText('Mia');
  await expect(page.locator('[data-testid^="pet-card-"]')).toBeVisible();

  // --- 3. Agendar ---
  await page.getByTestId('nav-agendamentos').click();
  await expect(page).toHaveURL('/agendamentos');

  await page.getByTestId('select-pet').selectOption({ label: 'Mia (Gato)' });
  await page.getByTestId('select-service').selectOption('Consulta Veterinária');
  await page.getByTestId('input-date').fill('2026-11-15');
  await page.getByTestId('input-time').fill('14:00');
  await page.getByTestId('btn-save-agenda').click();

  // confirma agendamento com sucesso
  await expect(page.getByTestId('error-message')).toContainText('Agendado com sucesso');

  // --- 4. Verificar no calendário ---
  // o dia 15 de novembro deve exibir badge amarelo
  await expect(page.getByTestId('cal-day-2026-11-15')).toBeVisible();
  await expect(page.getByTestId('cal-day-2026-11-15').locator('.cal-badge')).toBeVisible();

  // clicar no dia exibe o detalhado abaixo
  await page.getByTestId('cal-day-2026-11-15').click();
  await expect(page.getByTestId('day-appointments-list')).toContainText('Mia');
  await expect(page.getByTestId('day-appointments-list')).toContainText('Consulta Veterinária');

  // opcao de cancelar
  await expect(page.getByTestId('btn-cancel-appt')).toBeVisible();
});

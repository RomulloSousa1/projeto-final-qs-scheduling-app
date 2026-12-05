import { test, expect } from '@playwright/test';
import { dateInCurrentMonth, uid, randomTime, loginAsAdmin } from './helpers';

// CENÁRIO 1 - Caminho crítico completo (happy path multi-páginas)
test('fluxo completo: login -> cadastrar pet -> agendar -> verificar no calendário', async ({ page }) => {
  const petName = `Mia-${uid()}`;
  const date = dateInCurrentMonth(15);
  const time = randomTime();

  // 1. Login e redirecionamento
  await page.goto('/login');
  await expect(page.getByTestId('card-auth')).toBeVisible();
  await loginAsAdmin(page);

  // 2. Cadastrar Pet
  await page.getByTestId('input-pet-name').fill(petName);
  await page.getByTestId('input-pet-species').selectOption('Gato');
  await page.getByTestId('input-pet-breed').fill('Siamês');
  await page.getByTestId('input-pet-age').fill('2');
  await page.getByTestId('btn-save-pet').click();
  await expect(page.getByTestId('success-message')).toContainText('Pet cadastrado com sucesso');
  await expect(page.getByTestId('pets-list')).toContainText(petName);

  // 3. Agendar (segunda página)
  await page.getByTestId('nav-agendamentos').click();
  await expect(page).toHaveURL('/agendamentos');
  await page.getByTestId('select-pet').selectOption({ label: `${petName} (Gato)` });
  await page.getByTestId('select-service').selectOption('Consulta Veterinária');
  await page.getByTestId('input-date').fill(date);
  await page.getByTestId('input-time').fill(time);
  await page.getByTestId('btn-save-agenda').click();
  await expect(page.getByTestId('error-message')).toContainText('Agendado com sucesso');

  // 4. Verificar no calendário
  const day = page.getByTestId(`cal-day-${date}`);
  await expect(day.locator('.cal-badge')).toBeVisible();
  await day.click();
  await expect(page.getByTestId('day-appointments-list')).toContainText(petName);
  await expect(page.getByTestId('day-appointments-list')).toContainText('Consulta Veterinária');
  await expect(page.getByTestId('btn-cancel-appt').first()).toBeVisible();
});

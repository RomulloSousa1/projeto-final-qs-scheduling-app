import { test, expect } from '@playwright/test';
import { dateInCurrentMonth, uid, randomTime, loginAsAdmin, createPet } from './helpers';

// CENÁRIO 3 - Exceção no módulo de agendamento + CRUD de pets
test.describe('Pets e Agendamentos - fluxos de erro e CRUD', () => {
  test('agendar no mesmo dia/horário exibe aviso de conflito', async ({ page }) => {
    const petName = `Rex-${uid()}`;
    const date = dateInCurrentMonth(22);
    const time = randomTime();

    await loginAsAdmin(page);
    await createPet(page, petName, 'Cão');
    await page.getByTestId('nav-agendamentos').click();

    const agendar = async () => {
      await page.getByTestId('select-pet').selectOption({ label: `${petName} (Cão)` });
      await page.getByTestId('select-service').selectOption('Banho');
      await page.getByTestId('input-date').fill(date);
      await page.getByTestId('input-time').fill(time);
      await page.getByTestId('btn-save-agenda').click();
    };

    await agendar();
    await expect(page.getByTestId('error-message')).toContainText('Agendado com sucesso');

    await agendar();
    await expect(page.getByTestId('conflict-error')).toContainText('Conflito');
  });

  test('editar e excluir um pet reflete na lista', async ({ page }) => {
    const petName = `Bolt-${uid()}`;
    const novoNome = `${petName}-Editado`;

    await loginAsAdmin(page);
    await createPet(page, petName);

    const card = page.locator('[data-testid^="pet-card-"]', { hasText: petName });
    await card.getByTestId('btn-edit-pet').click();
    await page.getByTestId('input-pet-name').fill(novoNome);
    await page.getByTestId('btn-save-pet').click();
    await expect(page.getByTestId('success-message')).toContainText('atualizado');
    await expect(page.getByTestId('pets-list')).toContainText(novoNome);

    page.once('dialog', (d) => d.accept()); // confirm() de exclusão
    await page.locator('[data-testid^="pet-card-"]', { hasText: novoNome })
      .getByTestId('btn-delete-pet').click();
    await expect(page.getByTestId('pets-list')).not.toContainText(novoNome);
  });

  test('cancelar um agendamento remove o item do calendário', async ({ page }) => {
    const petName = `Nina-${uid()}`;
    const date = dateInCurrentMonth(25);

    await loginAsAdmin(page);
    await createPet(page, petName, 'Gato');
    await page.getByTestId('nav-agendamentos').click();
    await page.getByTestId('select-pet').selectOption({ label: `${petName} (Gato)` });
    await page.getByTestId('select-service').selectOption('Banho');
    await page.getByTestId('input-date').fill(date);
    await page.getByTestId('input-time').fill(randomTime());
    await page.getByTestId('btn-save-agenda').click();

    await page.getByTestId(`cal-day-${date}`).click();
    await expect(page.getByTestId('day-appointments-list')).toContainText(petName);

    page.once('dialog', (d) => d.accept());
    await page.getByTestId('btn-cancel-appt').first().click();
    // ao cancelar o último agendamento do dia, o painel de detalhes é fechado
    await expect(page.getByTestId('day-detail')).toBeHidden();
    await expect(page.getByTestId(`cal-day-${date}`).locator('.cal-badge')).toHaveCount(0);
  });
});

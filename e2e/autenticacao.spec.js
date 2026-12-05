import { test, expect } from '@playwright/test';
import { uid, loginAsAdmin } from './helpers';

// CENÁRIO 2 - Fluxos de exceção/erro do usuário na interface (autenticação)
test.describe('Autenticação - erros e permissões', () => {
  test('senha incorreta exibe mensagem de erro e permanece no login', async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('input-login-email').fill('admin@teste.com');
    await page.getByTestId('input-login-password').fill('senhaerrada');
    await page.getByTestId('btn-login').click();

    await expect(page.getByTestId('error-message')).toContainText('E-mail ou senha inválidos');
    await expect(page).toHaveURL(/\/login/);
  });

  test('senha curta é barrada pela validação do formulário', async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('input-login-email').fill('admin@teste.com');
    await page.getByTestId('input-login-password').fill('123');
    await page.getByTestId('btn-login').click();

    await expect(page.getByTestId('error-message')).toContainText('pelo menos 6 caracteres');
    await expect(page).toHaveURL(/\/login/);
  });

  test('bloqueio de permissão: rotas protegidas redirecionam visitante para /login', async ({ page }) => {
    await page.goto('/pets');
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/agendamentos');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByTestId('card-auth')).toBeVisible();
  });

  test('logout encerra a sessão e bloqueia o acesso novamente', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByTestId('btn-logout').click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/pets');
    await expect(page).toHaveURL(/\/login/);
  });

  // CENÁRIO 3 (parte 1) - cadastro de nova conta + login com ela
  test('cadastro de nova conta seguido de login com a conta criada', async ({ page }) => {
    const email = `qa-${uid()}@teste.com`;
    await page.goto('/login');
    await page.getByTestId('tab-register').click();
    await page.getByTestId('input-register-name').fill('Pessoa QA');
    await page.getByTestId('input-register-email').fill(email);
    await page.getByTestId('input-register-password').fill('123456');
    await page.getByTestId('btn-register').click();

    await expect(page.getByTestId('success-message')).toContainText('Conta criada com sucesso');
    await expect(page.getByTestId('input-login-email')).toHaveValue(email);

    await page.getByTestId('input-login-password').fill('123456');
    await page.getByTestId('btn-login').click();
    await expect(page).toHaveURL('/pets');
    await expect(page.getByTestId('pets-empty')).toBeVisible();
  });
});

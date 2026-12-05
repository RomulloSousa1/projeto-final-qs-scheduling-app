import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useAuthStore } from '../auth';
import { createFakeStorage, jsonResponse, stubFetch } from './helpers';

/**
 * Dublês: STUB de fetch (respostas fixas), MOCK/SPY de fetch (verifica URL/corpo/headers)
 * e FAKE de localStorage (em memória). Nenhum acesso real a rede ou disco.
 */
let storage;
let fetchMock;

beforeEach(() => {
  storage = createFakeStorage();
  vi.stubGlobal('localStorage', storage);
  fetchMock = stubFetch();
  setActivePinia(createPinia());
});
afterEach(() => vi.unstubAllGlobals());

describe('auth store', () => {
  it('login com sucesso guarda token/usuário e persiste no storage', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, { token: 'abc', user: { id: 1, email: 'a@b.com', name: 'Ana' } }),
    );
    const auth = useAuthStore();

    await auth.login('a@b.com', '123456');

    expect(auth.isAuthenticated).toBe(true);
    expect(auth.user.name).toBe('Ana');
    expect(storage.getItem('token')).toBe('abc');
    expect(JSON.parse(storage.getItem('user')).email).toBe('a@b.com');
  });

  it('login chama POST /login com e-mail e senha no corpo (mock verifica a chamada)', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { token: 't', user: {} }));
    await useAuthStore().login('a@b.com', '123456');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:3000/api/login');
    expect(opts.method).toBe('POST');
    expect(JSON.parse(opts.body)).toEqual({ email: 'a@b.com', password: '123456' });
  });

  it('login com erro da API lança a mensagem e não autentica', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { error: 'E-mail ou senha inválidos' }));
    const auth = useAuthStore();

    await expect(auth.login('a@b.com', 'errada')).rejects.toThrow('E-mail ou senha inválidos');
    expect(auth.isAuthenticated).toBe(false);
    expect(storage.getItem('token')).toBeNull();
  });

  it('login com resposta de erro sem JSON usa mensagem padrão', async () => {
    fetchMock.mockResolvedValue(jsonResponse(500, undefined));
    await expect(useAuthStore().login('a@b.com', '123456')).rejects.toThrow('Login falhou');
  });

  it('register com sucesso guarda token e envia name/email/password', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { token: 'xyz', user: { id: 2, name: 'Bia' } }));
    const auth = useAuthStore();

    await auth.register('Bia', 'bia@b.com', '123456');

    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:3000/api/register');
    expect(JSON.parse(opts.body)).toEqual({ name: 'Bia', email: 'bia@b.com', password: '123456' });
    expect(auth.token).toBe('xyz');
  });

  it('register com e-mail duplicado lança erro da API', async () => {
    fetchMock.mockResolvedValue(jsonResponse(409, { error: 'E-mail já cadastrado' }));
    await expect(useAuthStore().register('X', 'x@x.com', '123456')).rejects.toThrow(
      'E-mail já cadastrado',
    );
  });

  it('logout limpa estado e storage', async () => {
    storage.setItem('token', 'abc');
    storage.setItem('user', JSON.stringify({ id: 1 }));
    const auth = useAuthStore();
    expect(auth.isAuthenticated).toBe(true); // lido do storage fake

    auth.logout();

    expect(auth.isAuthenticated).toBe(false);
    expect(auth.user).toBeNull();
    expect(storage.getItem('token')).toBeNull();
    expect(storage.getItem('user')).toBeNull();
  });

  it('getMe com sessão inválida lança erro', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { error: 'x' }));
    const auth = useAuthStore();
    auth.token = 'velho';
    await expect(auth.getMe()).rejects.toThrow('Sessão inválida');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer velho');
  });
});

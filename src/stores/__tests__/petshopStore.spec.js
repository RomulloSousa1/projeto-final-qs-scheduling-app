import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePetshopStore } from '../petshopStore';
import { createFakeStorage, jsonResponse, stubFetch } from './helpers';

/**
 * Dublês: STUB de fetch (respostas fixas), SPY (vi.fn registra chamadas),
 * FAKE de localStorage e STUB de `location` (para observar o redirecionamento do 401).
 */
let fetchMock;
let storage;
let fakeLocation;

beforeEach(() => {
  storage = createFakeStorage({ token: 'tok', user: '{"id":1}' });
  fakeLocation = { pathname: '/pets', href: '' };
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('location', fakeLocation);
  fetchMock = stubFetch();
  setActivePinia(createPinia());
});
afterEach(() => vi.unstubAllGlobals());

describe('petshopStore - leitura', () => {
  it('load popula pets e agendamentos a partir da API', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, [{ id: 1, name: 'Rex' }]))
      .mockResolvedValueOnce(jsonResponse(200, [{ id: 9, date: '2026-12-10', time: '10:00' }]));
    const store = usePetshopStore();

    await store.load();

    expect(store.petsList).toHaveLength(1);
    expect(store.appointmentsList[0].id).toBe(9);
    expect(store.apiOnline).toBe(true);
    // spy: token do storage enviado no header
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer tok');
  });

  it('load com 401 limpa a sessão e redireciona para /login', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { error: 'Token inválido' }));
    const store = usePetshopStore();

    await store.load();

    expect(storage.getItem('token')).toBeNull();
    expect(fakeLocation.href).toBe('/login');
  });

  it('load com falha de rede marca a API como offline', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const store = usePetshopStore();
    await store.load();
    expect(store.apiOnline).toBe(false);
  });

  it('_nextId devolve max+1 e 1 para lista vazia', () => {
    const store = usePetshopStore();
    expect(store._nextId([])).toBe(1);
    expect(store._nextId([{ id: 3 }, { id: 7 }])).toBe(8);
  });
});

describe('petshopStore - escrita', () => {
  it('createPet envia POST e insere o pet retornado no topo da lista', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 5, name: 'Mia', species: 'Gato' }));
    const store = usePetshopStore();

    const pet = await store.createPet({ name: 'Mia', species: 'Gato' });

    expect(pet.id).toBe(5);
    expect(store.petsList[0].name).toBe('Mia');
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:3000/api/pets');
    expect(opts.method).toBe('POST');
  });

  it('createPet com erro de validação da API propaga a mensagem', async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, { error: 'Nome e espécie são obrigatórios' }));
    const store = usePetshopStore();
    await expect(store.createPet({})).rejects.toThrow('Nome e espécie são obrigatórios');
    expect(store.petsList).toHaveLength(0);
  });

  it('createPet com rede fora do ar cai para modo offline (fallback local)', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const store = usePetshopStore();

    const pet = await store.createPet({ name: 'Local', species: 'Cão' });

    expect(store.apiOnline).toBe(false);
    expect(pet.id).toBe(1);
    expect(store.petsList[0].name).toBe('Local');
  });

  it('createAppointment com 409 lança erro marcado como conflito', async () => {
    fetchMock.mockResolvedValue(jsonResponse(409, { error: 'Conflito: horário ocupado' }));
    const store = usePetshopStore();

    await expect(
      store.createAppointment({ pet_id: 1, date: '2026-12-10', time: '10:00' }),
    ).rejects.toMatchObject({ conflict: true, message: 'Conflito: horário ocupado' });
    expect(store.appointmentsList).toHaveLength(0);
  });

  it('createAppointment offline também detecta conflito localmente', async () => {
    const store = usePetshopStore();
    store.apiOnline = false;
    store.appointments = [{ id: 1, date: '2026-12-10', time: '10:00' }];

    await expect(
      store.createAppointment({ date: '2026-12-10', time: '10:00' }),
    ).rejects.toMatchObject({ conflict: true });
    expect(fetchMock).not.toHaveBeenCalled(); // spy: nenhuma chamada de rede offline
  });

  it('removePet remove da lista local após DELETE ok', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));
    const store = usePetshopStore();
    store.pets = [{ id: 1 }, { id: 2 }];

    await store.removePet(1);

    expect(store.petsList.map((p) => p.id)).toEqual([2]);
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3000/api/pets/1');
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
  });
});

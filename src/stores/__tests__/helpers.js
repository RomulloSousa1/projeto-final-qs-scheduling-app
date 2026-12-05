import { vi } from 'vitest';

/** FAKE: implementação funcional (em memória) de localStorage. */
export function createFakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
    _dump: () => ({ ...data }),
  };
}

/** Constrói uma resposta fake no formato mínimo usado pelas stores. */
export function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      if (body === undefined) throw new Error('sem corpo');
      return body;
    },
  };
}

/** STUB/SPY de fetch: instala vi.fn() global e devolve o mock. */
export function stubFetch() {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

# Estratégia de Testes — Pirâmide de Testes

```
          /\
         /E2E\          poucos, lentos, alto valor  (Playwright)  ~9 cenários
        /------\
       /Integra-\       médios                      (Supertest)   ~30 testes
      /  ção     \
     /------------\
    /  Unitários   \    muitos, rápidos             (Vitest)      ~45 testes
   /----------------\
```

## Nível 1 — Unitários (Vitest, em memória)

Objetivo: validar regras de negócio isoladas, sem rede, disco ou relógio real.

| Dublê | Onde | Para que serve |
|---|---|---|
| **Stub** | `appointmentRules.spec.js` (`fixedClock`); `*Store.spec.js` (`fetch` com respostas fixas) | Torna o teste determinístico (data/hora e API sempre iguais) |
| **Dummy** | `appointmentRules.spec.js` (`dummyClock`) | Preenche parâmetro que **não deve** ser usado; se for chamado, o teste falha |
| **Spy** | `vi.fn()` em `hasConflict` e `fetch` | Verifica **quantas vezes** e **com quais argumentos** a dependência foi chamada |
| **Mock** | `fetchMock.mock.calls[0]` (URL, método, corpo) e `hasConflict.mockReturnValue(true)` | Verifica a **interação** esperada com o colaborador |
| **Fake** | `createFakeStorage()` em `stores/__tests__/helpers.js` | Implementação simplificada e funcional de `localStorage` em memória |

Para viabilizar o isolamento, `validateAppointment` recebe `clock` e `hasConflict` por injeção de dependência.

## Nível 2 — Integração (Vitest + Supertest)

Objetivo: validar a **comunicação real** entre rotas Express, middleware de autenticação e persistência — **sem dublês**, para evitar falsos positivos.

- Cada spec usa um **arquivo de banco temporário exclusivo** (`helpers.js`), apagado ao final.
- As asserções leem o **arquivo do banco** após cada requisição (não confiam só na resposta HTTP).
- Cobre: 401 sem/ com token inválido, logout invalidando token, hash de senha, CRUD persistido, ordenação, conflito 409 sem gravar duplicata, isolamento entre usuários, validações 400 sem efeito colateral.

## Nível 3 — E2E (Playwright)

| Requisito | Cenário |
|---|---|
| Caminho crítico (happy path multi-páginas) | `fluxo-petshop.spec.js`: login → redirecionamento → cadastro de pet → agendamento → feedback + calendário |
| Fluxo de exceção/erro | `autenticacao.spec.js` (senha errada, senha curta, bloqueio de rota protegida), `agendamento-erros.spec.js` (conflito) |
| Evidências automáticas | `playwright.config.js`: `video: 'on'`, `screenshot: 'only-on-failure'`, `trace: 'retain-on-failure'`, `outputDir: test-artifacts` |

Boas práticas anti-flakiness: seletores `data-testid`, asserções com auto-wait (`expect(...).toBeVisible/ToContainText`), dados únicos por execução (`uid()`, horário aleatório), datas sempre no mês corrente, execução serial (`workers: 1`) por compartilharem o mesmo banco.

## Itens fora do escopo / limitações

- Persistência em arquivo JSON (e não SQLite).
- Senhas com SHA-256 simples (sem salt) — suficiente para fins didáticos.

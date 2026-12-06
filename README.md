# PetShop QA — Projeto Final de Qualidade de Software

Trabalho final de **Testes e Qualidade de Software**: estratégia de testes baseada na **Pirâmide de Testes** (unitários, integração e E2E) aplicada a um sistema de agendamento para pet shop.

## 1. Identificação da Equipe

| Nome completo | Matrícula | Contribuição principal |
|---|---|---|
| Wallison Vieira Rodrigues | PI23100655 | Front-end (Vue 3: login, pets, agendamentos) |
| André Lucca de Sousa Oliveira | PI23100883 | Testes unitários — regras de negócio (`appointmentRules`) |
| Janaelson da Silva | PI23100302 | Testes unitários — stores com dublês (`auth`, `petshopStore`) |
| Gregory Isaque Texeira da Silva | PI23100290 | Testes de integração (API + persistência + autenticação) |
| Caio Leonardo Vasconcelos de Morais | PI23100046 | Testes E2E (Playwright) |
| Maria Geovanna Vieira Alves | PI23100681 | Documentação (README e estratégia de testes) |
| Romulo Constantino Sousa Silva | PI23100812 | CI (GitHub Actions), evidências E2E e `.gitignore` |

## 2. Descrição do Sistema

Aplicação web para um pet shop gerenciar pets e agendar serviços.

**Módulos funcionais (interligados):**

1. **Autenticação** — cadastro, login e logout; token Bearer; rotas protegidas no front (router guard) e no back (middleware).
2. **Pets** — CRUD de pets do usuário logado.
3. **Agendamentos** — agenda serviços (Banho, Tosa, Consulta Veterinária) para um pet, com calendário mensal e detecção de conflito de data/horário. Depende dos módulos 1 e 2.

**Telas navegáveis:** `/login` → `/pets` → `/agendamentos`.

**Stack:** Vue 3 + Pinia + Vue Router + Vite (front) · Node.js + Express (API) · persistência em arquivo JSON (`dev.json`, ou o caminho em `DB_PATH`) · Vitest + Supertest (unit/integração) · Playwright (E2E).

**Usuário padrão (seed):** `admin@teste.com` / `123456`

### Estrutura de pastas

```
src/                      Front-end (views, stores, router, utils)
  utils/__tests__/        Testes unitários (regras e validações)
  stores/__tests__/       Testes unitários das stores (com dublês)
server/index.js           API Express + persistência
server/__tests__/         Testes de integração (api.spec.js + integration/)
e2e/                      Testes ponta a ponta (Playwright)
docs/                     Estratégia de testes e evidências E2E
.github/workflows/        CI
```

## 3. Mapeamento da Suíte de Testes

| Nível | Arquivo | O que está sendo validado | Dublê / Ferramenta |
|---|---|---|---|
| Unitário | `src/utils/__tests__/validators.spec.js` | Validação de login/cadastro e conflito de horário | Vitest (funções puras) |
| Unitário | `src/utils/__tests__/appointmentRules.spec.js` | Data passada, expediente, validação completa de agendamento | **Stub** (relógio fixo), **Dummy** (relógio que não pode ser chamado), **Spy/Mock** (`vi.fn` na função de conflito) |
| Unitário | `src/stores/__tests__/auth.spec.js` | Login, registro, logout, erros da API e persistência da sessão | **Stub** de `fetch`, **Mock** (verifica URL/corpo), **Fake** de `localStorage` |
| Unitário | `src/stores/__tests__/petshopStore.spec.js` | Carga de dados, CRUD, 401, 409, modo offline e erros de validação | **Stub/Spy** de `fetch`, **Fake** de `localStorage`, **Stub** de `location` |
| Integração | `server/__tests__/api.spec.js` | Fluxo de login, pets e agendamentos via HTTP | Supertest + app Express real |
| Integração | `server/__tests__/integration/auth-middleware.spec.js` | Middleware de autenticação em rotas protegidas (sem token, token falso, logout) | Supertest + app real (sem dublês) |
| Integração | `server/__tests__/integration/persistencia.spec.js` | Rotas gravam/leem do banco real (arquivo), hash de senha, isolamento entre usuários, conflito 409 | Supertest + arquivo de banco real e temporário |
| E2E | `e2e/fluxo-petshop.spec.js` | **Caminho crítico**: login → cadastrar pet → agendar → ver no calendário | Playwright (Chromium) |
| E2E | `e2e/autenticacao.spec.js` | **Exceções**: senha errada, senha curta, rota protegida bloqueada, logout; cadastro + login | Playwright |
| E2E | `e2e/agendamento-erros.spec.js` | Conflito de horário, editar/excluir pet, cancelar agendamento | Playwright |

Detalhes e justificativas em [`docs/estrategia-de-testes.md`](docs/estrategia-de-testes.md).

## 4. Instruções de Instalação e Execução

### Pré-requisitos

- **Node.js 20 ou superior** (inclui npm) — verifique com `node -v`
- Portas **3000** (API) e **5173** (front) livres
- Git

### Instalação

```bash
git clone https://github.com/RomulloSousa1/projeto-final-qs-scheduling-app.git
cd projeto-final-qs-scheduling-app
npm install
npx playwright install chromium     # navegador usado nos testes E2E
```

### Executar a aplicação

```bash
npm run dev
```

Abre a API em http://localhost:3000 e o front em http://localhost:5173 (login: `admin@teste.com` / `123456`).

### Executar os testes

| Comando | O que executa |
|---|---|
| `npm run test:unit` | Testes unitários (em memória, rápidos) |
| `npm run test:integration` | Testes de integração (API + banco temporário) |
| `npm test` | Unitários + integração |
| `npm run test:e2e` | E2E com Playwright (sobe a aplicação automaticamente) |
| `npm run test:all` | **Comando único**: unitários + integração + E2E |

> Para o E2E, **encerre qualquer `npm run dev` em andamento** (ou deixe-o rodando: o Playwright reutiliza o servidor existente).

### Evidências do E2E

Cada execução grava **vídeo** de todos os testes, **screenshot** e **trace** em caso de falha em `test-artifacts/`, além do relatório HTML em `playwright-report/` (`npx playwright show-report`).

### Suíte completa do zero

```bash
npm install && npx playwright install chromium && npm run test:all
```

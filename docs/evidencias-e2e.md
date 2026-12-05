# Evidências de execução dos testes E2E

Os testes E2E (Playwright) geram evidências automaticamente, sem passo manual.

| Evidência | Quando é gerada | Onde fica |
|---|---|---|
| Vídeo (`.webm`) | Sempre, para cada teste | `test-artifacts/<teste>/video.webm` |
| Screenshot | Somente em falha | `test-artifacts/<teste>/test-failed-1.png` |
| Trace (linha do tempo, rede, DOM) | Somente em falha | `test-artifacts/<teste>/trace.zip` |
| Relatório HTML | Sempre | `playwright-report/` |

## Como consultar

```bash
npm run test:e2e
npx playwright show-report                 # abre o relatório HTML
npx playwright show-trace test-artifacts/<pasta-do-teste>/trace.zip
```

## No GitHub Actions

O job `e2e` de `.github/workflows/ci.yml` publica `test-artifacts/` e `playwright-report/` como o artefato **e2e-evidencias**, mesmo quando os testes falham. Para baixar: aba *Actions* → execução → *Artifacts*.

## Cenários cobertos

1. Caminho crítico: login → pets → agendamento → calendário (`fluxo-petshop.spec.js`)
2. Exceções: senha errada, senha curta, rota protegida, conflito de horário (`autenticacao.spec.js`, `agendamento-erros.spec.js`)
3. Fluxos auxiliares: cadastro de conta, editar/excluir pet, cancelar agendamento

const os = require('os');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

/**
 * Cria um arquivo de banco ISOLADO por spec e carrega o app real (Express + persistência).
 * Nenhum dublê: as requisições passam pelo app de verdade e gravam em arquivo de verdade.
 */
function createIsolatedApp() {
  const dbFile = path.join(os.tmpdir(), `petshop-int-${crypto.randomUUID()}.json`);
  process.env.DB_PATH = dbFile;
  const app = require('../../index');
  return {
    app,
    dbFile,
    readDb: () => JSON.parse(fs.readFileSync(dbFile, 'utf8')),
    cleanup: () => { try { fs.unlinkSync(dbFile); } catch (e) { /* ok */ } },
  };
}

module.exports = { createIsolatedApp };

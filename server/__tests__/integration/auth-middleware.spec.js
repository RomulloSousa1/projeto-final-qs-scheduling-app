// @vitest-environment node
import { describe, test, expect, afterAll } from 'vitest';
const request = require('supertest');
const { createIsolatedApp } = require('./helpers');

const ctx = createIsolatedApp();
afterAll(() => ctx.cleanup());

const PROTECTED = [
  ['get', '/api/pets'],
  ['post', '/api/pets'],
  ['get', '/api/appointments'],
  ['post', '/api/appointments'],
];

async function login(email = 'admin@teste.com', password = '123456') {
  const res = await request(ctx.app).post('/api/login').send({ email, password });
  return res.body.token;
}

describe('Integração: middleware de autenticação x rotas protegidas', () => {
  test.each(PROTECTED)('%s %s sem Authorization retorna 401', async (method, url) => {
    const res = await request(ctx.app)[method](url).send({});
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/Token/i);
  });

  test('esquema diferente de Bearer é rejeitado (401)', async () => {
    const res = await request(ctx.app).get('/api/pets').set('Authorization', 'Basic abc');
    expect(res.status).toBe(401);
  });

  test('token inventado é rejeitado (401)', async () => {
    const res = await request(ctx.app).get('/api/pets').set('Authorization', 'Bearer token-falso');
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/inválido/i);
  });

  test('token obtido no login real libera a rota protegida (200)', async () => {
    const token = await login();
    const res = await request(ctx.app).get('/api/pets').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  test('após logout o mesmo token deixa de funcionar (401)', async () => {
    const token = await login();
    const out = await request(ctx.app).post('/api/logout').set('Authorization', `Bearer ${token}`);
    expect(out.status).toBe(200);
    const res = await request(ctx.app).get('/api/pets').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  test('usuário recém-cadastrado já pode usar o token devolvido no registro', async () => {
    const reg = await request(ctx.app)
      .post('/api/register')
      .send({ name: 'Novo', email: 'novo@teste.com', password: '123456' });
    expect(reg.status).toBe(201);
    const res = await request(ctx.app)
      .get('/api/appointments')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

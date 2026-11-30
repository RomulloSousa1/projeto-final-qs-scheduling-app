// @vitest-environment node
import { describe, test, expect, afterAll } from 'vitest';
const request = require('supertest');
const os = require('os');
const path = require('path');
const fs = require('fs');

const TEST_DB = path.join(os.tmpdir(), `petshop-api-test-${process.pid}.json`);
try { fs.unlinkSync(TEST_DB); } catch (e) {}
process.env.DB_PATH = TEST_DB;

const app = require('../index');

afterAll(() => {
  try { fs.unlinkSync(TEST_DB); } catch (e) {}
});

async function loginAdmin() {
  const res = await request(app)
    .post('/api/login')
    .send({ email: 'admin@teste.com', password: '123456' });
  expect(res.status).toBe(200);
  return res.body.token;
}
const auth = (token) => ({ Authorization: 'Bearer ' + token });

describe('API PetShop QA (integracao SQLite)', () => {
  test('POST /api/login admin credenciais padrao', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ email: 'admin@teste.com', password: '123456' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('admin@teste.com');
  });

  test('POST /api/login senha invalida retorna 401', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ email: 'admin@teste.com', password: 'senhaerrada' });
    expect(res.status).toBe(401);
  });

  test('POST /api/register cadastra novo usuario', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({ name: 'QA Teste', email: 'qa@teste.com', password: '123456' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
  });

  test('POST /api/register email duplicado retorna 409', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({ name: 'QA Teste 2', email: 'qa@teste.com', password: '123456' });
    expect(res.status).toBe(409);
  });

  test('GET /api/pets sem token retorna 401', async () => {
    const res = await request(app).get('/api/pets');
    expect(res.status).toBe(401);
  });

  test('GET /api/pets com token retorna lista', async () => {
    const token = await loginAdmin();
    const res = await request(app).get('/api/pets').set(auth(token));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('POST /api/pets cria pet', async () => {
    const token = await loginAdmin();
    const res = await request(app)
      .post('/api/pets')
      .set(auth(token))
      .send({ name: 'Rex QA', species: 'Cão', breed: 'Vira-lata', age: 3 });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Rex QA');
    expect(res.body.species).toBe('Cão');
    globalThis.__PET_ID = res.body.id;
  });

  test('PUT /api/pets/:id atualiza pet', async () => {
    const token = await loginAdmin();
    const id = Number(globalThis.__PET_ID);
    const res = await request(app)
      .put(`/api/pets/${id}`)
      .set(auth(token))
      .send({ name: 'Rex Atualizado', species: 'Cão', breed: 'Vira-lata', age: 4 });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Rex Atualizado');
    expect(res.body.age).toBe(4);
  });

  test('GET /api/appointments com token', async () => {
    const token = await loginAdmin();
    const res = await request(app)
      .get('/api/appointments')
      .set(auth(token));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('POST /api/appointments cria agendamento', async () => {
    const token = await loginAdmin();
    const id = Number(globalThis.__PET_ID);
    const res = await request(app)
      .post('/api/appointments')
      .set(auth(token))
      .send({ pet_id: id, pet_name: 'Rex Atualizado', service: 'Banho', date: '2026-12-01', time: '10:00' });
    expect(res.status).toBe(201);
    expect(res.body.service).toBeDefined();
    globalThis.__APPT_ID = res.body.id;
  });

  test('POST /api/appointments mesmo data+horario retorna 409 conflito', async () => {
    const token = await loginAdmin();
    const id = Number(globalThis.__PET_ID);
    const res = await request(app)
      .post('/api/appointments')
      .set(auth(token))
      .send({ pet_id: id, pet_name: 'Rex Atualizado', service: 'Tosa', date: '2026-12-01', time: '10:00' });
    expect(res.status).toBe(409);
    expect(res.body.error).toContain('Conflito');
  });

  test('DELETE /api/appointments/:id cancela agendamento', async () => {
    const token = await loginAdmin();
    const id = Number(globalThis.__APPT_ID);
    const res = await request(app)
      .delete(`/api/appointments/${id}`)
      .set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  test('DELETE /api/pets/:id exclui pet', async () => {
    const token = await loginAdmin();
    const id = Number(globalThis.__PET_ID);
    const res = await request(app)
      .delete(`/api/pets/${id}`)
      .set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});

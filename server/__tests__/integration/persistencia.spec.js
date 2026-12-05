// @vitest-environment node
import { describe, test, expect, afterAll } from 'vitest';
const request = require('supertest');
const { createIsolatedApp } = require('./helpers');

const ctx = createIsolatedApp();
afterAll(() => ctx.cleanup());

const bearer = (t) => ({ Authorization: `Bearer ${t}` });

async function newUser(tag) {
  const res = await request(ctx.app)
    .post('/api/register')
    .send({ name: `User ${tag}`, email: `${tag}@teste.com`, password: '123456' });
  expect(res.status).toBe(201);
  return res.body.token;
}

describe('Integração: rotas + persistência real (arquivo do banco)', () => {
  test('registro grava o usuário no banco com senha em hash (nunca em texto puro)', async () => {
    await newUser('hash');
    const row = ctx.readDb().users.find((u) => u.email === 'hash@teste.com');
    expect(row).toBeDefined();
    expect(row.password).not.toBe('123456');
    expect(row.password).toMatch(/^[a-f0-9]{64}$/);
  });

  test('POST /api/pets grava no banco e GET devolve o mesmo registro (escrita + leitura)', async () => {
    const token = await newUser('pets');
    const created = await request(ctx.app)
      .post('/api/pets')
      .set(bearer(token))
      .send({ name: 'Thor', species: 'Cão', breed: 'Poodle', age: 5 });
    expect(created.status).toBe(201);

    const inDb = ctx.readDb().pets.find((p) => p.id === created.body.id);
    expect(inDb).toMatchObject({ name: 'Thor', species: 'Cão', breed: 'Poodle', age: 5 });

    const list = await request(ctx.app).get('/api/pets').set(bearer(token));
    expect(list.body.map((p) => p.name)).toContain('Thor');
  });

  test('PUT atualiza o registro persistido e DELETE o remove do banco', async () => {
    const token = await newUser('crud');
    const { body: pet } = await request(ctx.app)
      .post('/api/pets').set(bearer(token)).send({ name: 'Bob', species: 'Cão' });

    const put = await request(ctx.app)
      .put(`/api/pets/${pet.id}`).set(bearer(token))
      .send({ name: 'Bob Jr', species: 'Cão', age: 2 });
    expect(put.status).toBe(200);
    expect(ctx.readDb().pets.find((p) => p.id === pet.id).name).toBe('Bob Jr');

    const del = await request(ctx.app).delete(`/api/pets/${pet.id}`).set(bearer(token));
    expect(del.status).toBe(200);
    expect(ctx.readDb().pets.some((p) => p.id === pet.id)).toBe(false);
  });

  test('fluxo pet -> agendamento: persiste e lista ordenado por data/hora', async () => {
    const token = await newUser('agenda');
    const { body: pet } = await request(ctx.app)
      .post('/api/pets').set(bearer(token)).send({ name: 'Lua', species: 'Gato' });

    const base = { pet_id: pet.id, pet_name: 'Lua', service: 'Banho' };
    for (const [date, time] of [['2026-12-20', '15:00'], ['2026-12-10', '09:00'], ['2026-12-20', '08:00']]) {
      const r = await request(ctx.app).post('/api/appointments').set(bearer(token)).send({ ...base, date, time });
      expect(r.status).toBe(201);
    }
    expect(ctx.readDb().appointments.filter((a) => a.pet_id === pet.id)).toHaveLength(3);

    const list = await request(ctx.app).get('/api/appointments').set(bearer(token));
    expect(list.body.map((a) => `${a.date} ${a.time}`)).toEqual([
      '2026-12-10 09:00', '2026-12-20 08:00', '2026-12-20 15:00',
    ]);
  });

  test('conflito de horário retorna 409 e NÃO grava segundo registro', async () => {
    const token = await newUser('conflito');
    const body = { pet_id: 1, pet_name: 'X', service: 'Tosa', date: '2026-12-30', time: '11:00' };
    expect((await request(ctx.app).post('/api/appointments').set(bearer(token)).send(body)).status).toBe(201);
    const dup = await request(ctx.app).post('/api/appointments').set(bearer(token)).send(body);
    expect(dup.status).toBe(409);
    const rows = ctx.readDb().appointments.filter((a) => a.date === '2026-12-30' && a.time === '11:00');
    expect(rows).toHaveLength(1);
  });

  test('isolamento: usuário B não vê nem apaga dados do usuário A', async () => {
    const a = await newUser('donoA');
    const b = await newUser('donoB');
    const { body: pet } = await request(ctx.app)
      .post('/api/pets').set(bearer(a)).send({ name: 'Secreto', species: 'Cão' });

    const listB = await request(ctx.app).get('/api/pets').set(bearer(b));
    expect(listB.body.some((p) => p.id === pet.id)).toBe(false);

    const delB = await request(ctx.app).delete(`/api/pets/${pet.id}`).set(bearer(b));
    expect(delB.status).toBe(404);
    expect(ctx.readDb().pets.some((p) => p.id === pet.id)).toBe(true); // continua no banco
  });

  test('mesmo horário em usuários diferentes não conflita', async () => {
    const a = await newUser('slotA');
    const b = await newUser('slotB');
    const body = { pet_id: 1, pet_name: 'P', service: 'Banho', date: '2026-12-31', time: '10:00' };
    expect((await request(ctx.app).post('/api/appointments').set(bearer(a)).send(body)).status).toBe(201);
    expect((await request(ctx.app).post('/api/appointments').set(bearer(b)).send(body)).status).toBe(201);
  });

  test('validações: pet sem espécie e agendamento incompleto retornam 400 e nada é gravado', async () => {
    const token = await newUser('valida');
    const before = ctx.readDb();
    const pet = await request(ctx.app).post('/api/pets').set(bearer(token)).send({ name: 'SemEspecie' });
    const appt = await request(ctx.app).post('/api/appointments').set(bearer(token)).send({ service: 'Banho' });
    expect(pet.status).toBe(400);
    expect(appt.status).toBe(400);
    const after = ctx.readDb();
    expect(after.pets).toHaveLength(before.pets.length);
    expect(after.appointments).toHaveLength(before.appointments.length);
  });

  test('registro com senha curta retorna 400 e não cria usuário', async () => {
    const res = await request(ctx.app)
      .post('/api/register').send({ name: 'C', email: 'curta@teste.com', password: '123' });
    expect(res.status).toBe(400);
    expect(ctx.readDb().users.some((u) => u.email === 'curta@teste.com')).toBe(false);
  });
});

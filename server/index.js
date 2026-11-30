const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const dbPath = process.env.DB_PATH || path.join(__dirname, "..", "dev.json");
let db = null;

function loadDb() {
  if (fs.existsSync(dbPath)) {
    try {
      db = JSON.parse(fs.readFileSync(dbPath, "utf8"));
    } catch (e) {
      db = seedDb();
    }
  } else {
    db = seedDb();
  }
  if (!db.users) db.users = [];
  if (!db.pets) db.pets = [];
  if (!db.appointments) db.appointments = [];
  ensureSeed();
}

function seedDb() {
  return { users: [], pets: [], appointments: [] };
}

function ensureSeed() {
  const exists = db.users.some((u) => u.email === "admin@teste.com");
  if (!exists) {
    db.users.push({
      id: nextId("users"),
      name: "Administrador",
      email: "admin@teste.com",
      password: hashPassword("123456"),
      created_at: new Date().toISOString(),
    });
    saveDb();
    console.log("[seed] Usuário padrão criado: admin@teste.com / 123456");
  } else {
    console.log("[seed] Usuário padrão já existe: admin@teste.com");
  }
}

function saveDb() {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
  } catch (e) {
    console.error("[db] erro ao persistir:", e.message);
  }
}

function nextId(table) {
  const ids = db[table].map((r) => Number(r.id || 0));
  return ids.length ? Math.max(...ids) + 1 : 1;
}

function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function findUserByEmail(email) {
  return db.users.find((u) => u.email === email);
}

function findPet(id, userId) {
  return db.pets.find(
    (p) => Number(p.id) === Number(id) && Number(p.user_id) === Number(userId),
  );
}

function findAppointment(id, userId) {
  return db.appointments.find(
    (a) => Number(a.id) === Number(id) && Number(a.user_id) === Number(userId),
  );
}

function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token de autenticação necessário" });
  }
  const token = auth.slice(7);
  const user = db.users.find((u) => u._token === token);
  if (!user) {
    return res.status(401).json({ error: "Token inválido ou expirado" });
  }
  req.user = { userId: user.id, email: user.email, name: user.name };
  next();
}

const tokenUser = new Map();

app.post("/api/register", (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ error: "Nome, e-mail e senha são obrigatórios" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "A senha deve ter pelo menos 6 caracteres" });
    }
    if (findUserByEmail(email)) {
      return res.status(409).json({ error: "E-mail já cadastrado" });
    }
    const userId = nextId("users");
    const user = {
      id: userId,
      name,
      email,
      password: hashPassword(password),
      created_at: new Date().toISOString(),
    };
    db.users.push(user);
    saveDb();
    const token = crypto.randomBytes(24).toString("hex");
    user._token = token;
    tokenUser.set(token, { userId, email, name });
    return res.status(201).json({ token, user: { id: userId, email, name } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro interno ao cadastrar" });
  }
});

app.post("/api/login", (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "E-mail e senha são obrigatórios" });
    }
    const user = findUserByEmail(email);
    if (!user || user.password !== hashPassword(password)) {
      return res.status(401).json({ error: "E-mail ou senha inválidos" });
    }
    const token = crypto.randomBytes(24).toString("hex");
    user._token = token;
    tokenUser.set(token, {
      userId: user.id,
      email: user.email,
      name: user.name,
    });
    return res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro interno ao fazer login" });
  }
});

app.post("/api/logout", (req, res) => {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith("Bearer ")) {
    tokenUser.delete(auth.slice(7));
    const user = db.users.find((u) => u._token === auth.slice(7));
    if (user) delete user._token;
  }
  return res.json({ ok: true });
});

app.get("/api/pets", authenticate, (req, res) => {
  try {
    const pets = db.pets
      .filter((p) => Number(p.user_id) === Number(req.user.userId))
      .map((p) => ({
        id: p.id,
        name: p.name,
        species: p.species,
        breed: p.breed,
        age: p.age,
        user_id: p.user_id,
        created_at: p.created_at,
      }))
      .sort((a, b) => Number(b.id) - Number(a.id));
    return res.json(pets);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro ao listar pets" });
  }
});

app.post("/api/pets", authenticate, (req, res) => {
  try {
    const { name, species, breed, age } = req.body || {};
    if (!name || !species) {
      return res.status(400).json({ error: "Nome e espécie são obrigatórios" });
    }
    const pet = {
      id: nextId("pets"),
      name,
      species,
      breed: breed || null,
      age: age ? Number(age) : null,
      user_id: req.user.userId,
      created_at: new Date().toISOString(),
    };
    db.pets.push(pet);
    saveDb();
    return res.status(201).json(pet);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro ao salvar pet" });
  }
});

app.put("/api/pets/:id", authenticate, (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, species, breed, age } = req.body || {};
    const pet = findPet(id, req.user.userId);
    if (!pet) {
      return res.status(404).json({ error: "Pet não encontrado" });
    }
    pet.name = name;
    pet.species = species;
    pet.breed = breed || null;
    pet.age = age ? Number(age) : null;
    saveDb();
    return res.json({
      id: pet.id,
      name: pet.name,
      species: pet.species,
      breed: pet.breed,
      age: pet.age,
      user_id: pet.user_id,
      created_at: pet.created_at,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro ao atualizar pet" });
  }
});

app.delete("/api/pets/:id", authenticate, (req, res) => {
  try {
    const id = Number(req.params.id);
    const pet = findPet(id, req.user.userId);
    if (!pet) {
      return res.status(404).json({ error: "Pet não encontrado" });
    }
    db.pets = db.pets.filter((p) => Number(p.id) !== id);
    saveDb();
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro ao excluir pet" });
  }
});

app.get("/api/appointments", authenticate, (req, res) => {
  try {
    const appointments = db.appointments
      .filter((a) => Number(a.user_id) === Number(req.user.userId))
      .map((a) => ({
        id: a.id,
        pet_id: a.pet_id,
        pet_name: a.pet_name,
        service: a.service,
        date: a.date,
        time: a.time,
        user_id: a.user_id,
        created_at: a.created_at,
      }))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return res.json(appointments);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro ao listar agendamentos" });
  }
});

app.post("/api/appointments", authenticate, (req, res) => {
  try {
    const { pet_id, pet_name, service, date, time } = req.body || {};
    if (!pet_id || !pet_name || !service || !date || !time) {
      return res
        .status(400)
        .json({ error: "Todos os campos são obrigatórios" });
    }
    const conflict = db.appointments.find(
      (a) =>
        Number(a.user_id) === Number(req.user.userId) &&
        a.date === date &&
        a.time === time,
    );
    if (conflict) {
      return res
        .status(409)
        .json({
          error: "Conflito: já existe um agendamento para esta data e horário.",
          conflict,
        });
    }
    const appointment = {
      id: nextId("appointments"),
      pet_id: Number(pet_id),
      pet_name,
      service,
      date,
      time,
      user_id: req.user.userId,
      created_at: new Date().toISOString(),
    };
    db.appointments.push(appointment);
    saveDb();
    return res.status(201).json(appointment);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro ao agendar" });
  }
});

app.delete("/api/appointments/:id", authenticate, (req, res) => {
  try {
    const id = Number(req.params.id);
    const appt = findAppointment(id, req.user.userId);
    if (!appt) {
      return res.status(404).json({ error: "Agendamento não encontrado" });
    }
    db.appointments = db.appointments.filter((a) => Number(a.id) !== id);
    saveDb();
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erro ao cancelar agendamento" });
  }
});

loadDb();

if (require.main === module) {
  app.listen(PORT, () => {
    console.log("[server] PetShop QA rodando na porta " + PORT);
  });
}

module.exports = app;

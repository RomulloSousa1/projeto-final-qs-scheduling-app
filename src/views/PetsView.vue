<template>
  <div class="pets-page">
    <nav class="top-nav" data-testid="top-nav">
      <div class="brand">PetShop QA</div>
      <div class="nav-links">
        <a class="nav-link" data-testid="nav-pets" :class="{ active: activeView === 'pets' }" @click="activeView = 'pets'">Pets</a>
        <a class="nav-link" data-testid="nav-agendamentos" :class="{ active: activeView === 'agendamentos' }" @click="activeView = 'agendamentos'">Agendamentos</a>
        <button class="btn btn-danger" data-testid="btn-logout" @click="logout">Sair</button>
      </div>
    </nav>

    <div class="pets-layout">
      <!-- Coluna esquerda: formulário -->
      <section class="col form-col" data-testid="col-pet-form">
        <h2>{{ editingPet ? 'Editar Pet' : 'Cadastrar Pet' }}</h2>
        <div v-if="error" class="alert alert-error" data-testid="error-message" role="alert">{{ error }}</div>
        <div v-if="success && !editingPet" class="alert alert-success" data-testid="success-message" role="alert">{{ success }}</div>
        <form @submit.prevent="savePet" class="pet-form" data-testid="form-pet">
          <div class="field">
            <label>Nome</label>
            <input data-testid="input-pet-name" type="text" v-model="form.name" placeholder="Ex: Rex" required />
          </div>
          <div class="field">
            <label>Espécie</label>
            <select data-testid="input-pet-species" v-model="form.species" required>
              <option value="">Selecione</option>
              <option value="Cão">Cão</option>
              <option value="Gato">Gato</option>
              <option value="Outro">Outro</option>
            </select>
          </div>
          <div class="field">
            <label>Raça</label>
            <input data-testid="input-pet-breed" type="text" v-model="form.breed" placeholder="Ex: Vira-lata" />
          </div>
          <div class="field">
            <label>Idade (anos)</label>
            <input data-testid="input-pet-age" type="number" v-model="form.age" min="0" placeholder="0" />
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" data-testid="btn-save-pet">{{ editingPet ? 'Atualizar' : 'Salvar' }}</button>
            <button v-if="editingPet" type="button" class="btn btn-outline" data-testid="btn-cancel-pet" @click="cancelEdit">Cancelar</button>
          </div>
        </form>
      </section>

      <!-- Coluna direita: lista de pets -->
      <section class="col list-col" data-testid="col-pets-list">
        <h2>Meus Pets</h2>
        <div v-if="pets.length === 0" class="empty" data-testid="pets-empty">Nenhum pet cadastrado.</div>
        <div class="pets-list" data-testid="pets-list">
          <article v-for="pet in pets" :key="pet.id" class="pet-card" :data-testid="`pet-card-${pet.id}`">
            <div class="pet-info">
              <div class="pet-name">{{ pet.name }}</div>
              <div class="pet-meta">
                <span>{{ pet.species }}</span>
                <span v-if="pet.breed">· {{ pet.breed }}</span>
                <span v-if="pet.age != null">· {{ pet.age }} ano(s)</span>
              </div>
            </div>
            <div class="pet-actions">
              <button class="btn btn-outline" data-testid="btn-edit-pet" @click="editPet(pet)">Editar</button>
              <button class="btn btn-danger" data-testid="btn-delete-pet" @click="deletePet(pet.id)">Excluir</button>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from '@/stores/auth';
import { ref, onMounted } from 'vue';

const API = 'http://localhost:3000/api';
const auth = useAuthStore();
const activeView = ref('pets');
const pets = ref([]);
const form = ref({ name: '', species: '', breed: '', age: '' });
const editingPet = ref(null);
const error = ref('');
const success = ref('');

async function request(url, opts = {}) {
  const res = await fetch(`${API}${url}`, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}`, ...opts.headers },
    ...opts,
  });
  if (res.status === 401) { auth.logout(); location.href = '/login'; throw new Error('Sessão expirada'); }
  return res;
}

async function fetchPets() {
  error.value = '';
  const res = await request('/pets');
  pets.value = await res.json();
}

async function savePet() {
  error.value = '';
  success.value = '';
  if (!form.value.name || !form.value.species) { error.value = 'Nome e espécie são obrigatórios'; return; }
  const body = { name: form.value.name, species: form.value.species, breed: form.value.breed || null, age: form.value.age ? Number(form.value.age) : null };
  try {
    if (editingPet.value) {
      await request(`/pets/${editingPet.value}`, { method: 'PUT', body: JSON.stringify(body) });
      success.value = 'Pet atualizado com sucesso!';
    } else {
      await request('/pets', { method: 'POST', body: JSON.stringify(body) });
      success.value = 'Pet cadastrado com sucesso!';
      form.value = { name: '', species: '', breed: '', age: '' };
    }
    await fetchPets();
    cancelEdit();
  } catch (err) { error.value = err.message || 'Erro ao salvar pet'; }
}

async function deletePet(id) {
  if (!confirm('Deseja excluir este pet?')) return;
  try {
    await request(`/pets/${id}`, { method: 'DELETE' });
    await fetchPets();
    if (editingPet.value === id) cancelEdit();
  } catch (err) { error.value = err.message || 'Erro ao excluir pet'; }
}

function editPet(pet) {
  editingPet.value = pet.id;
  form.value = { name: pet.name, species: pet.species, breed: pet.breed || '', age: pet.age != null ? String(pet.age) : '' };
}

function cancelEdit() {
  editingPet.value = null;
  form.value = { name: '', species: '', breed: '', age: '' };
}

async function logout() {
  auth.logout();
  location.href = '/login';
}

onMounted(fetchPets);
</script>
.pets-page { min-height: 100vh; padding: 24px; background: #0f111a; display: flex; flex-direction: column; align-items: center; }
.top-nav { width: 100%; max-width: 960px; background: #181b28; border: 1px solid #2a2f45; border-radius: 10px; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
.brand { font-size: 20px; font-weight: 700; color: #f59e0b; letter-spacing: 1px; }
.nav-links { display: flex; gap: 14px; align-items: center; }
.nav-link { color: #cbd5e1; padding: 6px 12px; border-radius: 6px; font-size: 14px; }
.nav-link.active { color: #f59e0b; background: rgba(245,158,11,0.1); }
.pets-layout { width: 100%; max-width: 960px; display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
.col { background: #181b28; border: 1px solid #2a2f45; border-radius: 10px; padding: 20px; }
.col h2 { margin-top: 0; font-size: 17px; margin-bottom: 16px; color: #f8fafc; }
.alert { padding: 10px 14px; border-radius: 8px; margin-bottom: 14px; font-size: 13px; }
.alert-error { background: rgba(159,18,57,0.12); border: 1px solid #7f1d1d; color: #fecaca; }
.alert-success { background: rgba(16,185,129,0.12); border: 1px solid #15803d; color: #a7f3d0; }
.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
.field label { font-size: 13px; color: #cbd5e1; }
.field input, .field select { padding: 9px 12px; background: #0f111a; border: 1px solid #2a2f45; border-radius: 8px; color: #f8fafc; font-size: 14px; }
.field input:focus, .field select:focus { outline: none; border-color: #f59e0b; }
.form-actions { display: flex; gap: 10px; margin-top: 8px; }
.btn { padding: 9px 14px; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; }
.btn:active { transform: scale(0.98); }
.btn-primary { background: #f59e0b; color: #0f111a; }
.btn-primary:hover { background: #d97706; }
.btn-outline { background: transparent; border: 1px solid #2a2f45; color: #f8fafc; }
.btn-outline:hover { border-color: #f59e0b; color: #f59e0b; }
.btn-danger { background: #7f1d1d; color: #fecaca; }
.btn-danger:hover { background: #991b1b; }
.pets-list { display: flex; flex-direction: column; gap: 10px; }
.pet-card { display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; background: #0f111a; border: 1px solid #2a2f45; border-radius: 8px; }
.pet-info { flex: 1; }
.pet-name { font-weight: 700; color: #f8fafc; font-size: 15px; }
.pet-meta { color: #94a3b8; font-size: 13px; margin-top: 2px; }
.pet-actions { display: flex; gap: 8px; }
.empty { text-align: center; color: #94a3b8; font-size: 13px; padding: 16px; }
@media (max-width: 768px) { .pets-layout { grid-template-columns: 1fr; } }
</style>

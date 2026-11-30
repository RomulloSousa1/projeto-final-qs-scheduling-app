<template>
  <div class="auth-page" :class="{ 'lamp-on': lampOn }">
    <div class="lamp-wrapper">
      <svg class="lamp" viewBox="0 0 140 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Luminária">
        <circle class="lamp-glow" cx="70" cy="78" r="34" :style="{ opacity: lampOn ? 1 : 0 }" />
        <polygon class="lamp-shade" points="44,30 96,30 116,80 24,80" />
        <circle class="lamp-bulb" cx="70" cy="82" r="10" />
        <rect class="lamp-pole" x="65" y="80" width="10" height="86" rx="4" />
        <rect class="lamp-neck" x="56" y="160" width="28" height="10" rx="4" />
        <ellipse class="lamp-base" cx="70" cy="176" rx="40" ry="11" />
        <g class="lamp-cord-group" data-testid="btn-lamp-cord" @click="toggleLamp">
          <line x1="104" y1="78" x2="104" y2="132" />
          <circle cx="104" cy="137" r="6" />
        </g>
      </svg>
      <button class="btn-lamp-toggle" data-testid="btn-lamp-toggle" @click="toggleLamp" :aria-pressed="lampOn">
        {{ lampOn ? 'Apagar luz âmbar' : 'Acender luz âmbar' }}
      </button>
    </div>
    <main class="auth-card" data-testid="card-auth">
      <div class="tabs">
        <button class="tab" data-testid="tab-login" :class="{ active: activeTab === 'login' }" @click="switchTab('login')">Entrar</button>
        <button class="tab" data-testid="tab-register" :class="{ active: activeTab === 'register' }" @click="switchTab('register')">Criar Conta</button>
      </div>
      <div v-if="error" class="alert alert-error" data-testid="error-message" role="alert">{{ error }}</div>
      <div v-if="success" class="alert alert-success" data-testid="success-message" role="status">{{ success }}</div>

      <form v-if="activeTab === 'login'" @submit.prevent="handleSubmit" class="auth-form">
        <div class="field">
          <label>E-mail</label>
          <input data-testid="input-login-email" type="email" v-model="login.email" placeholder="admin@teste.com" required />
        </div>
        <div class="field">
          <label>Senha</label>
          <input data-testid="input-login-password" type="password" v-model="login.password" placeholder="••••••" required />
        </div>
        <button type="submit" class="btn btn-primary" data-testid="btn-login">Entrar</button>
      </form>

      <form v-else @submit.prevent="handleSubmit" class="auth-form">
        <div class="field">
          <label>Nome completo</label>
          <input data-testid="input-register-name" type="text" v-model="register.name" placeholder="Seu nome" required />
        </div>
        <div class="field">
          <label>E-mail</label>
          <input data-testid="input-register-email" type="email" v-model="register.email" placeholder="seu@email.com" required />
        </div>
        <div class="field">
          <label>Senha (mín. 6 caracteres)</label>
          <input data-testid="input-register-password" type="password" v-model="register.password" placeholder="••••••" required />
        </div>
        <button type="submit" class="btn btn-primary" data-testid="btn-register">Criar Conta</button>
      </form>
    </main>
  </div>
</template>

<script setup>
import { useAuthStore } from '@/stores/auth';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { validateLogin, validateRegister } from '@/utils/validators';
const auth = useAuthStore();
const router = useRouter();
const lampOn = ref(false);
const activeTab = ref('login');
const error = ref('');
const success = ref('');
const login = ref({ email: '', password: '' });
const register = ref({ name: '', email: '', password: '' });

function toggleLamp() { lampOn.value = !lampOn.value; }

function switchTab(tab) {
  activeTab.value = tab;
  error.value = '';
  success.value = '';
}

async function handleSubmit() {
  error.value = '';
  success.value = '';
  if (activeTab.value === 'login') {
    const { errors, valid } = validateLogin(login.value.email, login.value.password);
    if (!valid) { error.value = Object.values(errors).join(' '); return; }
    try {
      await auth.login(login.value.email, login.value.password);
      router.push('/pets');
    } catch (err) {
      error.value = err.message || 'Erro ao fazer login';
    }
  } else {
    const { errors, valid } = validateRegister(register.value.name, register.value.email, register.value.password);
    if (!valid) { error.value = Object.values(errors).join(' '); return; }
    try {
      await auth.register(register.value.name, register.value.email, register.value.password);
      auth.logout();
      success.value = 'Conta criada com sucesso! Faça login para continuar.';
      login.value.email = register.value.email;
      login.value.password = '';
      register.value = { name: '', email: '', password: '' };
      activeTab.value = 'login';
    } catch (err) {
      error.value = err.message || 'Erro ao cadastrar';
    }
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #0f111a;
  padding: 24px;
  position: relative;
}
.auth-page.lamp-on::after {
  content: '';
  position: fixed;
  inset: 0;
  background: radial-gradient(600px at 50% 24%, rgba(245, 158, 11, 0.18), transparent 60%);
  pointer-events: none;
  z-index: 0;
}
.lamp-wrapper { position: relative; z-index: 1; margin-bottom: 8px; text-align: center; }
.lamp { width: 150px; height: 210px; display: block; margin: 0 auto; overflow: visible; }
.lamp-glow { fill: #f59e0b; transition: opacity 0.3s ease; }
.lamp-shade { fill: #2a2f45; stroke: #3a4160; stroke-width: 2; transition: fill 0.3s ease, stroke 0.3s ease; }
.lamp-bulb { fill: #181b28; stroke: #2a2f45; stroke-width: 2; transition: fill 0.3s ease, stroke 0.3s ease; }
.lamp-pole { fill: #3a4160; transition: fill 0.3s ease; }
.lamp-neck { fill: #2a2f45; transition: fill 0.3s ease; }
.lamp-base { fill: #2a2f45; transition: fill 0.3s ease; }
.lamp-cord-group { cursor: pointer; }
.lamp-cord-group line { stroke: #5b6178; stroke-width: 3; stroke-linecap: round; transition: stroke 0.3s ease; }
.lamp-cord-group circle { fill: #5b6178; transition: fill 0.3s ease; }
.lamp-cord-group:hover circle { fill: #f59e0b; }
.auth-page.lamp-on .lamp-shade { fill: #f59e0b; stroke: #f59e0b; }
.auth-page.lamp-on .lamp-bulb { fill: #fff7ed; stroke: #f59e0b; }
.auth-page.lamp-on .lamp-pole { fill: #4a5170; }
.auth-page.lamp-on .lamp-neck { fill: #3a4160; }
.auth-page.lamp-on .lamp-base { fill: #3a4160; }

.btn-lamp-toggle {
  margin-top: 6px; padding: 8px 16px; background: #181b28; border: 1px solid #2a2f45;
  color: #f8fafc; border-radius: 6px; cursor: pointer; font-size: 13px; z-index: 1; position: relative;
}
.btn-lamp-toggle:hover { border-color: #f59e0b; color: #f59e0b; }

.auth-card {
  position: relative; z-index: 1; background: #181b28; border: 1px solid #2a2f45;
  border-radius: 12px; padding: 32px 28px; width: 100%; max-width: 400px;
  box-shadow: 0 20px 40px rgba(0,0,0,0.5);
}
.auth-page.lamp-on .auth-card {
  box-shadow: 0 0 30px rgba(245,158,11,0.35), 0 20px 40px rgba(0,0,0,0.5);
  border-color: #f59e0b;
}
.tabs { display: flex; gap: 8px; margin-bottom: 22px; border-bottom: 1px solid #2a2f45; padding-bottom: 12px; }
.tab {
  background: transparent; border: none; color: #94a3b8; padding: 8px 16px; cursor: pointer;
  font-size: 15px; border-radius: 6px 6px 0 0; margin-bottom: -1px; border-bottom: 2px solid transparent;
}
.tab.active { color: #f59e0b; border-bottom-color: #f59e0b; background: #181b28; }
.alert {
  padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 13px;
}
.alert-error {
  background: rgba(159,18,57,0.12); border: 1px solid #7f1d1d; color: #fecaca;
}
.alert-success {
  background: rgba(16,185,129,0.12); border: 1px solid #15803d; color: #a7f3d0;
}
.auth-form { display: flex; flex-direction: column; gap: 14px; }
.field { display: flex; flex-direction: column; gap: 6px; }
.field label { font-size: 13px; color: #cbd5e1; }
.field input {
  padding: 10px 12px; background: #0f111a; border: 1px solid #2a2f45; border-radius: 8px;
  color: #f8fafc; font-size: 14px;
}
.field input:focus { outline: none; border-color: #f59e0b; }
.btn { padding: 11px 16px; border: none; border-radius: 8px; font-size: 15px; font-weight: 600; cursor: pointer; }
.btn:active { transform: scale(0.98); }
.btn-primary { background: #f59e0b; color: #0f111a; }
.btn-primary:hover { background: #d97706; }
.hint { margin-top: 16px; font-size: 12px; color: #94a3b8; text-align: center; border-top: 1px solid #2a2f45; padding-top: 12px; }
</style>
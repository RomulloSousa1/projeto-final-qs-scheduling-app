<template>
  <div class="auth-page" :class="{ 'lamp-on': lampOn }">
    <div class="lamp-wrapper">
      <svg class="lamp" viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg">
        <path
          class="lamp-cord"
          data-testid="btn-lamp-cord"
          d="M 50 10 Q 30 20 30 45 Q 30 70 50 80 Q 70 90 70 60 Q 70 30 90 20"
          fill="none" stroke="#5b6178" stroke-width="5" stroke-linecap="round"
        />
        <circle class="lamp-bulb" cx="60" cy="95" r="22" fill="#181b28" stroke="#2a2f45" stroke-width="3" />
        <circle class="lamp-glow" cx="60" cy="95" r="16" fill="#f59e0b" :style="{ opacity: lampOn ? 1 : 0 }" />
        <rect x="50" y="125" width="20" height="10" fill="#2a2f45" rx="3" />
      </svg>
      <button class="btn-lamp-toggle" data-testid="btn-lamp-toggle" @click="toggleLamp" :aria-pressed="lampOn">
        {{ lampOn ? 'Apagar luz' : 'Acender luz âmbar' }}
      </button>
    </div>
    <main class="auth-card" data-testid="card-auth">
      <div class="tabs">
        <button class="tab" data-testid="tab-login" :class="{ active: activeTab === 'login' }" @click="activeTab = 'login'">Entrar</button>
        <button class="tab" data-testid="tab-register" :class="{ active: activeTab === 'register' }" @click="activeTab = 'register'">Criar Conta</button>
      </div>
      <div v-if="error" class="alert alert-error" data-testid="error-message" role="alert">{{ error }}</div>
      <form @submit.prevent="handleSubmit" class="auth-form">
        <div v-if="activeTab === 'login'" class="field">
          <label>E-mail</label>
          <input data-testid="input-login-email" type="email" v-model="login.email" placeholder="admin@teste.com" required />
        </div>
        <div class="field">
          <label>Senha</label>
          <input data-testid="input-login-password" type="password" v-model="login.password" placeholder="••••••" required />
        </div>
        <button type="submit" class="btn btn-primary" data-testid="btn-login">Entrar</button>
      </form>
      <form v-if="activeTab === 'register'" @submit.prevent="handleSubmit" class="auth-form">
        <div class="field"><label>Nome completo</label><input data-testid="input-register-name" type="text" v-model="register.name" placeholder="Seu nome" required /></div>
        <div class="field"><label>E-mail</label><input data-testid="input-register-email" type="email" v-model="register.email" placeholder="seu@email.com" required /></div>
        <div class="field"><label>Senha (mín. 6 caracteres)</label><input data-testid="input-register-password" type="password" v-model="register.password" placeholder="••••••" required /></div>
        <button type="submit" class="btn btn-primary" data-testid="btn-register">Criar Conta</button>
      </form>
      <div class="hint" data-testid="hint-credentials">Credencial padrão: admin@teste.com / 123456</div>
    </main>
  </div>
</template>

<script setup>
import { useAuthStore } from '@/stores/auth';
import { ref } from 'vue';
import { validateLogin, validateRegister } from '@/utils/validators';
const auth = useAuthStore();
const lampOn = ref(false);
const activeTab = ref('login');
const error = ref('');
const login = ref({ email: '', password: '' });
const register = ref({ name: '', email: '', password: '' });
function toggleLamp() { lampOn.value = !lampOn.value; }
function clearError() { error.value = ''; }
async function handleSubmit() {
  clearError();
  if (activeTab.value === 'login') {
    const { errors, valid } = validateLogin(login.email, login.password);
    if (!valid) { error.value = Object.values(errors).join(' '); return; }
    try { await auth.login(login.email, login.password); error.value = ''; } catch (err) { error.value = err.message || 'Erro ao fazer login'; }
  } else {
    const { errors, valid } = validateRegister(register.name, register.email, register.password);
    if (!valid) { error.value = Object.values(errors).join(' '); return; }
    try { await auth.register(register.name, register.email, register.password); error.value = ''; } catch (err) { error.value = err.message || 'Erro ao cadastrar'; }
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
  background: radial-gradient(600px at 50% 28%, rgba(245, 158, 11, 0.18), transparent 60%);
  pointer-events: none;
  z-index: 0;
}
.lamp-wrapper { position: relative; z-index: 1; margin-bottom: 10px; text-align: center; }
.lamp { width: 120px; height: 160px; display: block; margin: 0 auto; }
.lamp-cord { cursor: pointer; transition: stroke 0.3s ease; }
.lamp-cord:hover { stroke: #f59e0b; }
.lamp-bulb { transition: fill 0.3s ease, stroke 0.3s ease; }
.auth-page.lamp-on .lamp-bulb { fill: #f59e0b; stroke: #f59e0b; }
.lamp-glow { transition: opacity 0.3s ease; }
.btn-lamp-toggle {
  margin-top: 10px; padding: 8px 16px; background: #181b28; border: 1px solid #2a2f45;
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
.alert-error {
  background: rgba(159,18,57,0.12); border: 1px solid #7f1d1d; color: #fecaca;
  padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 13px;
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


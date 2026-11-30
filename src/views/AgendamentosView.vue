<template>
  <div class="agenda-page">
    <nav class="top-nav" data-testid="top-nav">
      <div class="brand">PetShop QA</div>
      <div class="nav-links">
        <a class="nav-link" data-testid="nav-pets" :class="{ active: activeView === 'pets' }" @click="activeView = 'pets'">Pets</a>
        <a class="nav-link" data-testid="nav-agendamentos" :class="{ active: activeView === 'agendamentos' }" @click="activeView = 'agendamentos'">Agendamentos</a>
        <button class="btn btn-danger" data-testid="btn-logout" @click="logout">Sair</button>
      </div>
    </nav>
    <div class="agenda-layout">
      <section class="col form-col" data-testid="col-agenda-form">
        <h2>Novo Agendamento</h2>
        <div v-if="error" class="alert alert-error" data-testid="error-message" role="alert">{{ error }}</div>
        <div v-if="conflict" class="alert alert-conflict" data-testid="conflict-error" role="alert">{{ conflict }}</div>
        <form @submit.prevent="saveAppointment" class="agenda-form" data-testid="form-agenda">
          <div class="field"><label>Pet</label><select data-testid="select-pet" v-model="form.petId" required><option value="">Selecione um pet</option><option v-for="pet in pets" :key="pet.id" :value="pet.id">{{ pet.name }} ({{ pet.species }})</option></select></div>
          <div class="field"><label>Serviço</label><select data-testid="select-service" v-model="form.service" required><option value="">Selecione</option><option value="Banho">Banho</option><option value="Tosa">Tosa</option><option value="Consulta Veterinária">Consulta Veterinária</option></select></div>
          <div class="field"><label>Data</label><input data-testid="input-date" type="date" v-model="form.date" required /></div>
          <div class="field"><label>Horário</label><input data-testid="input-time" type="time" v-model="form.time" required /></div>
          <button type="submit" class="btn btn-primary" data-testid="btn-save-agenda">Agendar</button>
        </form>
      </section>
      <section class="col cal-col" data-testid="col-calendar">
        <h2>Calendário</h2>
        <div class="cal-nav"><button class="btn cal-btn" data-testid="btn-prev-month" @click="prevMonth">&lt;</button><span class="cal-month" data-testid="cal-month">{{ monthName }} {{ currentYear }}</span><button class="btn cal-btn" data-testid="btn-next-month" @click="nextMonth">&gt;</button></div>
        <div class="calendar-grid" data-testid="calendar-grid"><div class="cal-weekday" v-for="d in weekdays" :key="d">{{ d }}</div><button v-for="day in calendarDays" :key="day.date" class="cal-day" :data-testid="`cal-day-${day.date}`" :class="{ today: day.today, has: day.count > 0, selected: selectedDate === day.date }" @click="selectDay(day.date)"><span class="cal-day-num">{{ day.num }}</span><span v-if="day.count > 0" class="cal-badge">{{ day.count }}</span></button></div>
        <div v-if="selectedDate" class="day-detail" data-testid="day-detail"><h3>Agendamentos de {{ selectedDate }}</h3><div v-if="dayAppointments.length === 0" class="empty" data-testid="day-appointments-empty">Nenhum agendamento nesta data.</div><ul class="day-list" data-testid="day-appointments-list"><li v-for="a in dayAppointments" :key="a.id" class="day-item"><span>{{ a.pet_name }} - {{ a.service }} às {{ a.time }}</span><button class="btn btn-danger btn-sm" data-testid="btn-cancel-appt" @click="cancelAppointment(a.id)">Cancelar</button></li></ul></div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from '@/stores/auth';
import { ref, computed, onMounted, watch } from 'vue';
const API = 'http://localhost:3000/api';
const auth = useAuthStore();
const activeView = ref('agendamentos');
const pets = ref([]);
const appointments = ref([]);
const form = ref({ petId: '', service: '', date: '', time: '' });
const error = ref('');
const conflict = ref('');
const now = new Date();
const currentYear = ref(now.getFullYear());
const currentMonth = ref(now.getMonth());
const selectedDate = ref(null);
const weekdays = ['DOM','SEG','TER','QUA','QUI','SEX','SAB'];
async function request(url, opts = {}) {
  const res = await fetch(`${API}${url}`, { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}`, ...opts.headers }, ...opts });
  if (res.status === 401) { auth.logout(); location.href = '/login'; throw new Error('Sessão expirada'); }
  return res;
}
async function fetchData() {
  error.value = '';
  const [rp, ra] = await Promise.all([request('/pets'), request('/appointments')]);
  pets.value = await rp.json();
  appointments.value = await ra.json();
}
const monthName = computed(() => {
  const m = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  return m[currentMonth.value];
});
const calendarDays = computed(() => {
  const year = currentYear.value;
  const month = currentMonth.value;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = new Date().toISOString().slice(0, 10);
  const days = [];
  for (let i = 0; i < firstDay; i++) days.push({ date: '', num: '', empty: true });
  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${year}-${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const count = appointments.value.filter((a) => a.date === date).length;
    days.push({ date, num: String(d), empty: false, today: date === todayStr, count });
  }
  return days;
});
const dayAppointments = computed(() => {
  if (!selectedDate.value) return [];
  return appointments.value.filter((a) => a.date === selectedDate.value).sort((a, b) => a.time.localeCompare(b.time));
});
function prevMonth() { if (currentMonth.value === 0) { currentMonth.value = 11; currentYear.value--; } else currentMonth.value--; }
function nextMonth() { if (currentMonth.value === 11) { currentMonth.value = 0; currentYear.value++; } else currentMonth.value++; }
function selectDay(date) { selectedDate.value = date; }
async function saveAppointment() {
  error.value = '';
  conflict.value = '';
  if (!form.value.petId || !form.value.service || !form.value.date || !form.value.time) { error.value = 'Preencha todos os campos'; return; }
  const pet = pets.value.find((p) => String(p.id) === form.value.petId);
  try {
    const res = await request('/appointments', { method: 'POST', body: JSON.stringify({ pet_id: Number(form.value.petId), pet_name: pet ? pet.name : '', service: form.value.service, date: form.value.date, time: form.value.time }) });
    if (res.status === 409) { const err = await res.json(); conflict.value = err.error || 'Conflito de horário'; return; }
    const data = await res.json();
    appointments.value.push(data);
    form.value = { petId: '', service: '', date: '', time: '' };
    error.value = 'Agendado com sucesso!';
    setTimeout(() => error.value = '', 3000);
  } catch (err) { error.value = err.message || 'Erro ao agendar'; }
}
async function cancelAppointment(id) {
  if (!confirm('Cancelar este agendamento?')) return;
  try {
    await request(`/appointments/${id}`, { method: 'DELETE' });
    appointments.value = appointments.value.filter((a) => a.id !== id);
    if (selectedDate.value && dayAppointments.value.length === 0) selectedDate.value = null;
  } catch (err) { error.value = err.message || 'Erro ao cancelar'; }
}
function logout() { auth.logout(); location.href = '/login'; }
watch([currentYear, currentMonth], () => fetchData());
onMounted(fetchData);
</script>
<style scoped>
.agenda-page { min-height: 100vh; padding: 24px; background: #0f111a; display: flex; flex-direction: column; align-items: center; }
.top-nav { width: 100%; max-width: 960px; background: #181b28; border: 1px solid #2a2f45; border-radius: 10px; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
.brand { font-size: 20px; font-weight: 700; color: #f59e0b; letter-spacing: 1px; }
.nav-links { display: flex; gap: 14px; align-items: center; }
.nav-link { color: #cbd5e1; padding: 6px 12px; border-radius: 6px; font-size: 14px; }
.nav-link.active { color: #f59e0b; background: rgba(245,158,11,0.1); }
.agenda-layout { width: 100%; max-width: 960px; display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
.col { background: #181b28; border: 1px solid #2a2f45; border-radius: 10px; padding: 20px; }
.col h2 { margin-top: 0; font-size: 17px; margin-bottom: 16px; color: #f8fafc; }
.alert { padding: 10px 14px; border-radius: 8px; margin-bottom: 14px; font-size: 13px; }
.alert-error { background: rgba(159,18,57,0.12); border: 1px solid #7f1d1d; color: #fecaca; }
.alert-conflict { background: rgba(245,158,11,0.12); border: 1px solid #b45309; color: #fcd34d; }
.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
.field label { font-size: 13px; color: #cbd5e1; }
.field select, .field input { padding: 9px 12px; background: #0f111a; border: 1px solid #2a2f45; border-radius: 8px; color: #f8fafc; font-size: 14px; }
.field select:focus, .field input:focus { outline: none; border-color: #f59e0b; }

.form-actions, .agenda-form button[type="submit"] { display: flex; gap: 10px; margin-top: 8px; }
.btn { padding: 9px 14px; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; }
.btn:active { transform: scale(0.98); }
.btn-primary { background: #f59e0b; color: #0f111a; }
.btn-primary:hover { background: #d97706; }
.btn-outline { background: transparent; border: 1px solid #2a2f45; color: #f8fafc; }
.btn-outline:hover { border-color: #f59e0b; color: #f59e0b; }
.btn-danger { background: #7f1d1d; color: #fecaca; }
.btn-danger:hover { background: #991b1b; }
.btn-sm { padding: 5px 9px; font-size: 12px; }
.cal-nav { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; gap: 10px; }
.cal-month { font-weight: 700; color: #f59e0b; font-size: 15px; }
.cal-btn { background: #181b28; border: 1px solid #2a2f45; color: #f8fafc; width: 34px; height: 34px; border-radius: 6px; cursor: pointer; }
.cal-btn:hover { border-color: #f59e0b; color: #f59e0b; }
.calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.cal-weekday { text-align: center; font-size: 11px; color: #64748b; font-weight: 700; padding: 6px 0; }
.cal-day { background: #0f111a; border: 1px solid #2a2f45; border-radius: 8px; height: 52px; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; color: #cbd5e1; font-size: 14px; position: relative; }
.cal-day.empty { background: transparent; border: none; cursor: default; }
.cal-day.today { border-color: #f59e0b; color: #f59e0b; font-weight: 700; }
.cal-day.has { border-color: rgba(245,158,11,0.4); }
.cal-day.selected { background: #f59e0b; color: #0f111a; font-weight: 700; }
.cal-badge { position: absolute; top: 4px; right: 4px; background: #f59e0b; color: #0f111a; font-size: 10px; font-weight: 800; padding: 1px 5px; border-radius: 10px; min-width: 16px; text-align: center; }
.day-detail { margin-top: 18px; padding-top: 16px; border-top: 1px solid #2a2f45; }
.day-detail h3 { margin: 0 0 10px 0; font-size: 15px; color: #f8fafc; }
.empty { text-align: center; color: #94a3b8; font-size: 13px; padding: 8px; }
.day-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
.day-item { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; background: #0f111a; border: 1px solid #2a2f45; border-radius: 8px; }
.day-item span { color: #e2e8f0; font-size: 13px; }
@media (max-width: 768px) { .agenda-layout { grid-template-columns: 1fr; } }
</style>

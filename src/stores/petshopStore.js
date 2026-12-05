import { defineStore } from 'pinia';

const API = 'http://localhost:3000/api';
const TOKEN_KEY = 'token';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export const usePetshopStore = defineStore('petshop', {
  state: () => ({
    pets: [],
    appointments: [],
    apiOnline: true,
  }),
  getters: {
    petsList: (s) => s.pets,
    appointmentsList: (s) => s.appointments,
  },
  actions: {
    async _api(path, opts = {}) {
      const res = await fetch(`${API}${path}`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
          ...(opts.headers || {}),
        },
        ...opts,
      });
      let data = null;
      try {
        data = await res.json();
      } catch (e) {
        data = null;
      }
      return { res, data };
    },

    _handle401() {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (location.pathname !== '/login') location.href = '/login';
    },

    _nextId(list) {
      const ids = list.map((r) => Number(r.id) || 0);
      return ids.length ? Math.max(...ids) + 1 : 1;
    },

    async load() {
      try {
        const [rp, ra] = await Promise.all([this._api('/pets'), this._api('/appointments')]);
        if (rp.res.status === 401 || ra.res.status === 401) {
          this._handle401();
          return;
        }
        this.apiOnline = true;
        this.pets = Array.isArray(rp.data) ? rp.data : [];
        this.appointments = Array.isArray(ra.data) ? ra.data : [];
      } catch (e) {
        this.apiOnline = false;
      }
    },

    async createPet(payload) {
      if (this.apiOnline) {
        try {
          const { res, data } = await this._api('/pets', { method: 'POST', body: JSON.stringify(payload) });
          if (res.status === 401) { this._handle401(); throw new Error('Sessão expirada'); }
          if (!res.ok) throw new Error((data && data.error) || 'Erro ao salvar pet');
          this.pets.unshift(data);
          return data;
        } catch (e) {
          if (!(e instanceof TypeError)) throw e; // só falha de rede ativa o modo offline
          this.apiOnline = false;
        }
      }
      const pet = { id: this._nextId(this.pets), ...payload, created_at: new Date().toISOString() };
      this.pets.unshift(pet);
      return pet;
    },

    async updatePet(id, payload) {
      if (this.apiOnline) {
        try {
          const { res, data } = await this._api(`/pets/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
          if (res.status === 401) { this._handle401(); throw new Error('Sessão expirada'); }
          if (!res.ok) throw new Error((data && data.error) || 'Erro ao atualizar pet');
          const idx = this.pets.findIndex((p) => String(p.id) === String(id));
          if (idx >= 0) this.pets[idx] = data;
          return data;
        } catch (e) {
          if (!(e instanceof TypeError)) throw e; // só falha de rede ativa o modo offline
          this.apiOnline = false;
        }
      }
      const idx = this.pets.findIndex((p) => String(p.id) === String(id));
      if (idx >= 0) this.pets[idx] = { ...this.pets[idx], ...payload };
      return this.pets[idx];
    },

    async removePet(id) {
      if (this.apiOnline) {
        try {
          const { res, data } = await this._api(`/pets/${id}`, { method: 'DELETE' });
          if (res.status === 401) { this._handle401(); throw new Error('Sessão expirada'); }
          if (!res.ok) throw new Error((data && data.error) || 'Erro ao excluir pet');
        } catch (e) {
          if (!(e instanceof TypeError)) throw e; // só falha de rede ativa o modo offline
          this.apiOnline = false;
        }
      }
      this.pets = this.pets.filter((p) => String(p.id) !== String(id));
    },

    async createAppointment(payload) {
      if (this.apiOnline) {
        try {
          const { res, data } = await this._api('/appointments', { method: 'POST', body: JSON.stringify(payload) });
          if (res.status === 401) { this._handle401(); throw new Error('Sessão expirada'); }
          if (res.status === 409) {
            const err = new Error((data && data.error) || 'Conflito: já existe um agendamento para esta data e horário.');
            err.conflict = true;
            throw err;
          }
          if (!res.ok) throw new Error((data && data.error) || 'Erro ao agendar');
          this.appointments.push(data);
          return data;
        } catch (e) {
          if (!(e instanceof TypeError)) throw e;
          this.apiOnline = false;
        }
      }
      const conflict = this.appointments.find((a) => a.date === payload.date && a.time === payload.time);
      if (conflict) {
        const err = new Error('Conflito: já existe um agendamento para esta data e horário.');
        err.conflict = true;
        throw err;
      }
      const appt = { id: this._nextId(this.appointments), ...payload, created_at: new Date().toISOString() };
      this.appointments.push(appt);
      return appt;
    },

    async removeAppointment(id) {
      if (this.apiOnline) {
        try {
          const { res, data } = await this._api(`/appointments/${id}`, { method: 'DELETE' });
          if (res.status === 401) { this._handle401(); throw new Error('Sessão expirada'); }
          if (!res.ok) throw new Error((data && data.error) || 'Erro ao cancelar');
        } catch (e) {
          if (!(e instanceof TypeError)) throw e; // só falha de rede ativa o modo offline
          this.apiOnline = false;
        }
      }
      this.appointments = this.appointments.filter((a) => String(a.id) !== String(id));
    },
  },
});
import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/AuthView.vue'),
  },
  {
    path: '/pets',
    name: 'pets',
    component: () => import('@/views/PetsView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/agendamentos',
    name: 'agendamentos',
    component: () => import('@/views/AgendamentosView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/',
    redirect: '/login',
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, from, next) => {
  const auth = useAuthStore();
  if (to.matched.some((r) => r.meta.requiresAuth) && !auth.isAuthenticated) {
    return next('/login');
  }
  next();
});

export default router;

<template>
  <router-view />
</template>

<script setup>
import { useAuthStore } from './stores/auth';

const auth = useAuthStore();

auth.init();
</script>

<style>
#app {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
    'Helvetica Neue', Arial, sans-serif;
  background: #0f111a;
  color: #f8fafc;
  min-height: 100vh;
  margin: 0;
  padding: 0;
}
a {
  color: #f59e0b;
  text-decoration: none;
}
a:hover {
  text-decoration: underline;
}
</style>

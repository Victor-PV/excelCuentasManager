<script setup lang="ts">
// Pantalla vacía a propósito: faltan por decidir el diseño y el endpoint de lectura
</script>

<template>
  <main class="registros">
    <h2>Registros</h2>
  </main>
</template>

<style scoped>
.registros {
  flex: 1;
  width: 100%;
  max-width: 480px;
  min-width: 300px;
  min-height: 300px;
  margin: 0 auto;
  padding: calc(8px + env(safe-area-inset-top)) 16px 16px;
  box-sizing: border-box;
}

h2 {
  margin: 0;
  color: var(--brand);
  font-size: 1.4rem;
  font-weight: 600;
  line-height: 44px;
}
</style>

<script setup lang="ts">
defineProps<{ author: string }>()
</script>

<template>
  <aside class="not-affiliated" role="note">
    Concepto independiente de {{ author }} para Dapta — no afiliado
  </aside>
</template>

<style scoped>
.not-affiliated {
  padding: 0.5rem 1rem;
  background: var(--color-notice);
  color: var(--color-on-notice);
  font-size: 0.875rem;
  text-align: center;
}
</style>

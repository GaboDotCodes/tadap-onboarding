<script setup lang="ts">
defineProps<{ type?: 'button' | 'submit'; loading?: boolean }>()
</script>

<template>
  <button class="base-button" :type="type ?? 'button'" :disabled="loading" :aria-busy="loading">
    <slot />
  </button>
</template>

<style scoped>
.base-button {
  padding: 0.75rem 1.25rem;
  border: 0;
  border-radius: 0.5rem;
  background: var(--color-accent);
  color: var(--color-on-accent);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.base-button:disabled {
  opacity: 0.6;
  cursor: progress;
}
</style>

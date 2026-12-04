<script setup lang="ts">
import type { Finding } from '@tadap/schemas'

defineProps<{ finding: Finding }>()
</script>

<template>
  <li class="finding-item">
    <p class="text">{{ finding.text }}</p>
    <p class="source">
      Fuente:
      <a v-if="finding.source.url" :href="finding.source.url" target="_blank" rel="noopener noreferrer">
        {{ finding.source.label }}
      </a>
      <span v-else>{{ finding.source.label }}</span>
    </p>
  </li>
</template>

<style scoped>
.finding-item {
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
}
.text {
  margin: 0;
}
.source {
  margin: 0.25rem 0 0;
  color: var(--color-muted);
  font-size: 0.875rem;
}
</style>

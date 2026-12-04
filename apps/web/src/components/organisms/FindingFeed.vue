<script setup lang="ts">
import { injectStrict } from '../../contexts/inject-strict.ts'
import { ResearchKey } from '../../contexts/research.ts'
import FindingItem from '../molecules/FindingItem.vue'

const research = injectStrict(ResearchKey)
</script>

<template>
  <section class="finding-feed" aria-live="polite">
    <p v-if="research.hasFailed.value" role="alert">Se perdió la conexión con la investigación.</p>
    <p v-else-if="research.isStreaming.value && research.findings.value.length === 0">
      Investigando tu negocio…
    </p>
    <ol class="findings">
      <FindingItem
        v-for="(finding, index) in research.findings.value"
        :key="index"
        :finding="finding"
      />
    </ol>
  </section>
</template>

<style scoped>
.findings {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>

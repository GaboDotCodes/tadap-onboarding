<script setup lang="ts">
import { provide } from 'vue'
import FindingFeed from '../components/organisms/FindingFeed.vue'
import PageLayout from '../components/templates/PageLayout.vue'
import { useResearchStream } from '../composables/useResearchStream.ts'
import { ResearchKey } from '../contexts/research.ts'

const props = defineProps<{ researchId: string }>()

provide(ResearchKey, useResearchStream(() => props.researchId))
</script>

<template>
  <PageLayout>
    <template #header>
      <h1>Investigando tu negocio</h1>
    </template>
    <FindingFeed />
  </PageLayout>
</template>

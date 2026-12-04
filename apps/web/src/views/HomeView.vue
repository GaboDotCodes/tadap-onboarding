<script setup lang="ts">
import { provide } from 'vue'
import BusinessEntryForm from '../components/organisms/BusinessEntryForm.vue'
import PageLayout from '../components/templates/PageLayout.vue'
import { useBusinessEntry } from '../composables/useBusinessEntry.ts'
import { BusinessEntryKey } from '../contexts/business-entry.ts'

provide(BusinessEntryKey, useBusinessEntry())
</script>

<template>
  <PageLayout>
    <template #header>
      <h1>Tu agente de voz, armado con tu negocio</h1>
      <p>Escribe la web o el usuario de tu negocio y mira cómo lo investigamos en vivo.</p>
    </template>
    <BusinessEntryForm />
  </PageLayout>
</template>

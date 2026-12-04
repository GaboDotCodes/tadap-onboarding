<script setup lang="ts">
import { BusinessEntryKey } from '../../contexts/business-entry.ts'
import { injectStrict } from '../../contexts/inject-strict.ts'
import BaseButton from '../atoms/BaseButton.vue'
import TextInput from '../atoms/TextInput.vue'

const entry = injectStrict(BusinessEntryKey)
</script>

<template>
  <form class="business-entry-form" novalidate @submit.prevent="entry.submit">
    <TextInput
      v-model="entry.business.value"
      label="La web o usuario de tu negocio"
      placeholder="dapta.ai"
      :error="entry.errorMessage.value"
    />
    <BaseButton type="submit" :loading="entry.isSubmitting.value">Investigar mi negocio</BaseButton>
  </form>
</template>

<style scoped>
.business-entry-form {
  display: grid;
  gap: 1rem;
}
</style>

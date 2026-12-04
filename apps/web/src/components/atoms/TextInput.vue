<script setup lang="ts">
defineProps<{ label: string; placeholder?: string; error?: string }>()
const model = defineModel<string>({ required: true })
const id = `input-${Math.random().toString(36).slice(2)}`
</script>

<template>
  <div class="text-input">
    <label :for="id">{{ label }}</label>
    <input
      :id="id"
      v-model="model"
      type="text"
      autocomplete="off"
      :placeholder="placeholder"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? `${id}-error` : undefined"
    />
    <p v-if="error" :id="`${id}-error`" class="error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.text-input {
  display: grid;
  gap: 0.375rem;
}
label {
  font-weight: 600;
}
input {
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  font: inherit;
}
.error {
  margin: 0;
  color: var(--color-danger);
  font-size: 0.875rem;
}
</style>

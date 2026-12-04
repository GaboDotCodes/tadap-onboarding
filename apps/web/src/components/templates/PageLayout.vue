<template>
  <main class="page-layout">
    <header class="header">
      <slot name="header" />
    </header>
    <slot />
  </main>
</template>

<style scoped>
.page-layout {
  display: grid;
  gap: 1.5rem;
  max-width: 40rem;
  margin: 0 auto;
  padding: 2rem 1rem;
}
.header :deep(h1) {
  margin: 0 0 0.5rem;
}
</style>

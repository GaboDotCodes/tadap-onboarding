<script setup lang="ts">
import NotAffiliatedBanner from './components/atoms/NotAffiliatedBanner.vue'
import { AUTHOR } from './config.ts'
</script>

<template>
  <NotAffiliatedBanner :author="AUTHOR" />
  <RouterView />
</template>

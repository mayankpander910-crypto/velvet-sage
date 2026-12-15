<template>
  <router-view />
  <ToastHost />
</template>

<script setup>
import ToastHost from '@/components/ui/ToastHost.vue';
import { onMounted } from 'vue';
import { useSiteStore } from '@/stores/site.store.js';

const site = useSiteStore();
onMounted(() => site.load());
</script>

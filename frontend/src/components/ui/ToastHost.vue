<template>
  <!-- Global toast stack — bottom-centre on mobile, bottom-right on desktop -->
  <teleport to="body">
    <div class="pointer-events-none fixed inset-x-0 bottom-4 z-[120] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-5 sm:items-end" aria-live="polite" aria-atomic="false">
      <transition-group enter-active-class="transition duration-200" enter-from-class="opacity-0 translate-y-2" leave-active-class="transition duration-150" leave-to-class="opacity-0">
        <div
          v-for="t in toast.state.items"
          :key="t.id"
          class="pointer-events-auto flex w-full max-w-[420px] items-start gap-3 rounded-[8px] border px-4 py-3 shadow-lg"
          :class="{
            'border-[#c9dcc6] bg-[#F0F7EE] text-[#2f5a2c]': t.type === 'success',
            'border-[#e5c5c1] bg-[#FBEFED] text-[#8a3f35]': t.type === 'error',
            'border-black/10 bg-white text-charcoal': t.type === 'info',
          }"
          role="status"
        >
          <!-- icon -->
          <svg v-if="t.type === 'success'" class="mt-0.5 h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 13l4 4L19 7"/></svg>
          <svg v-else-if="t.type === 'error'" class="mt-0.5 h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.2v.3"/></svg>
          <svg v-else class="mt-0.5 h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.3"/></svg>
          <p class="flex-1 font-raleway text-[14px] leading-snug">{{ t.message }}</p>
          <button class="shrink-0 opacity-60 hover:opacity-100" aria-label="Dismiss notification" @click="toast.dismiss(t.id)">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </div>
      </transition-group>
    </div>
  </teleport>
</template>

<script setup>
import { useToast } from '@/composables/useToast.js';
const toast = useToast();
</script>

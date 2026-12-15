<template>
  <teleport to="body">
    <transition enter-active-class="transition duration-200" enter-from-class="opacity-0" leave-active-class="transition duration-150" leave-to-class="opacity-0">
      <div v-if="open" class="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" :aria-label="title" @mousedown.self="$emit('close')">
        <transition enter-active-class="transition duration-200" enter-from-class="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-[0.98]" appear>
          <div class="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[14px] bg-white shadow-xl sm:max-w-[560px] sm:rounded-[12px]" :class="wide ? 'sm:max-w-[760px]' : ''">
            <!-- Header -->
            <div class="flex items-center justify-between gap-4 border-b border-black/5 px-5 py-4">
              <h3 class="font-nixie text-[18px] font-semibold text-charcoal">{{ title }}</h3>
              <button type="button" class="flex h-9 w-9 items-center justify-center rounded-full text-ink/60 transition-colors hover:bg-black/5 hover:text-charcoal" aria-label="Close dialog" @click="$emit('close')">
                <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg>
              </button>
            </div>
            <!-- Body -->
            <div class="overflow-y-auto px-5 py-5">
              <slot />
            </div>
            <!-- Footer -->
            <div v-if="$slots.footer" class="flex flex-wrap items-center justify-end gap-2 border-t border-black/5 bg-cream/60 px-5 py-3.5">
              <slot name="footer" />
            </div>
          </div>
        </transition>
      </div>
    </transition>
  </teleport>
</template>

<script setup>
import { watch, onBeforeUnmount } from 'vue';

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  wide: { type: Boolean, default: false },
});
const emit = defineEmits(['close']);

function onKey(e) { if (e.key === 'Escape' && props.open) emit('close'); }
watch(() => props.open, (v) => {
  if (typeof document === 'undefined') return;
  document.body.style.overflow = v ? 'hidden' : '';
  if (v) window.addEventListener('keydown', onKey); else window.removeEventListener('keydown', onKey);
});
onBeforeUnmount(() => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); });
</script>

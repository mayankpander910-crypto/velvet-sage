<template>
  <div>
    <label v-if="label" class="input-label">{{ label }}</label>
    <div class="flex items-start gap-3">
      <!-- preview -->
      <div class="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-[8px] border border-black/10 bg-cream">
        <img v-if="modelValue" :src="previewSrc" alt="" class="h-full w-full object-cover" />
        <span v-else class="flex h-full w-full items-center justify-center text-ink/30">
          <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M21 15.5l-4.8-4.5L5 20"/></svg>
        </span>
        <span v-if="uploading" class="absolute inset-0 flex items-center justify-center bg-white/70">
          <span class="h-5 w-5 animate-spin rounded-full border-2 border-taupe/30 border-t-taupe"></span>
        </span>
      </div>
      <!-- controls -->
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap gap-2">
          <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-black/15 px-3 py-2 font-raleway text-[12.5px] font-semibold text-charcoal transition-colors hover:border-taupe hover:bg-peach/30">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>
            {{ uploading ? 'Uploading…' : 'Upload image' }}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="sr-only" :disabled="uploading" @change="onFile" />
          </label>
          <button v-if="modelValue" type="button" class="rounded-[6px] border border-black/15 px-3 py-2 font-raleway text-[12.5px] font-semibold text-ink/70 transition-colors hover:border-[#96463c] hover:text-[#96463c]" @click="$emit('update:modelValue', '')">Remove</button>
        </div>
        <input
          :value="modelValue"
          type="text"
          class="input-field mt-2 !py-2 !text-[13px]"
          placeholder="…or paste an image URL / path (e.g. /images/gallery-4.jpg)"
          @input="$emit('update:modelValue', $event.target.value)"
        />
        <p class="mt-1 font-raleway text-[11.5px] text-ink/50">JPG, PNG or WebP · up to 5 MB</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import adminService from '@/services/admin.service.js';
import { apiErrorMessage, assetUrl } from '@/services/api.js';
import { useToast } from '@/composables/useToast.js';

const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
});
const emit = defineEmits(['update:modelValue']);
const toast = useToast();
const uploading = ref(false);

const previewSrc = computed(() => assetUrl(props.modelValue));

async function onFile(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { toast.error('That image is larger than 5 MB — please choose a smaller file.'); return; }
  uploading.value = true;
  try {
    const res = await adminService.upload(file);
    emit('update:modelValue', res.url);
    toast.success('Image uploaded.');
  } catch (err) {
    toast.error(apiErrorMessage(err));
  } finally {
    uploading.value = false;
  }
}
</script>

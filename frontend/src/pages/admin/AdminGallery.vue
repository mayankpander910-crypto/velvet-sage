<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="font-raleway text-[14px] text-ink/70">Photos shown on the public Gallery page. Upload your own work — the first {{ 8 }} keep the page light, everything else loads on scroll.</p>
      <button type="button" class="btn-primary !px-4 !py-2.5 !text-[12px]" @click="openUpload()">+ Add Photos</button>
    </div>

    <div v-if="loading" class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6" aria-hidden="true">
      <div v-for="i in 12" :key="i" class="aspect-[5/6] animate-pulse rounded-[8px] bg-white"></div>
    </div>

    <div v-else-if="items.length" class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      <figure v-for="g in items" :key="g.id" class="group relative overflow-hidden rounded-[8px] border border-black/5 bg-white">
        <img :src="assetUrl(g.url)" :alt="g.alt || 'Gallery image'" class="aspect-[5/6] w-full object-cover" loading="lazy" />
        <figcaption class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2.5 pb-2 pt-6">
          <p class="truncate font-raleway text-[11.5px] font-semibold text-white">{{ g.category || 'Uncategorised' }}</p>
          <p class="truncate font-raleway text-[10.5px] text-white/75">{{ g.alt || '—' }}</p>
        </figcaption>
        <button type="button" class="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#96463c] opacity-0 shadow transition-opacity group-hover:opacity-100" :aria-label="`Delete ${g.alt || 'image'}`" @click="remove(g)">
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>
        </button>
      </figure>
    </div>

    <div v-else class="rounded-[10px] border border-dashed border-black/15 bg-white px-6 py-16 text-center">
      <p class="font-nixie text-[18px] text-charcoal">The gallery is empty</p>
      <p class="mt-1 font-raleway text-[13.5px] text-ink/60">Upload your first photos to bring the Gallery page to life.</p>
      <button type="button" class="btn-primary mt-4 !px-5 !py-2.5 !text-[12px]" @click="openUpload()">+ Add Photos</button>
    </div>

    <!-- Upload modal -->
    <BaseModal :open="modal.open" title="Add gallery photos" @close="modal.open = false">
      <div class="space-y-4">
        <ImageUploadField v-model="modal.form.url" label="Photo *" />
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="input-label" for="gl-cat">Category</label>
            <select id="gl-cat" v-model="modal.form.category" class="input-field">
              <option value="">Uncategorised</option>
              <option v-for="c in categoryOptions" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
          <div>
            <label class="input-label" for="gl-sort">Sort order</label>
            <input id="gl-sort" v-model.number="modal.form.sortOrder" type="number" min="0" class="input-field" />
          </div>
        </div>
        <div>
          <label class="input-label" for="gl-alt">Alt text <span class="font-normal normal-case text-ink/50">(for accessibility &amp; SEO)</span></label>
          <input id="gl-alt" v-model.trim="modal.form.alt" type="text" maxlength="160" class="input-field" placeholder="e.g. Soft blonde balayage styled in loose waves" />
        </div>
        <p class="font-raleway text-[12.5px] text-ink/55">Tip: gather several photos above, then click “Add photo” for each before closing.</p>
        <p v-if="modal.error" class="rounded-[6px] border border-[#e5c5c1] bg-[#F7E8E6] px-3 py-2 font-raleway text-[13px] text-[#96463c]">{{ modal.error }}</p>
      </div>
      <template #footer>
        <button type="button" class="btn-outline !px-4 !py-2.5 !text-[12px]" :disabled="saving" @click="modal.open = false">Done</button>
        <button type="button" class="btn-primary !px-5 !py-2.5 !text-[12px]" :disabled="saving" @click="add">{{ saving ? 'Adding…' : '+ Add photo' }}</button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup>
import { reactive, ref, computed, onMounted } from 'vue';
import adminService from '@/services/admin.service.js';
import { apiErrorMessage, assetUrl } from '@/services/api.js';
import { useToast } from '@/composables/useToast.js';
import { useSiteStore } from '@/stores/site.store.js';
import BaseModal from '@/components/ui/BaseModal.vue';
import ImageUploadField from '@/components/admin/ImageUploadField.vue';

const toast = useToast();
const site = useSiteStore();
const items = ref([]);
const loading = ref(true);
const saving = ref(false);
const modal = reactive({ open: false, error: '', form: { url: '', alt: '', category: '', sortOrder: 0 } });

const categoryOptions = computed(() => {
  const fromGallery = items.value.map((g) => g.category).filter(Boolean);
  const defaults = ['Balayage', 'Colour', 'Cuts', 'Styling', 'Updos', 'Salon'];
  return [...new Set([...defaults, ...fromGallery])];
});

async function load() {
  loading.value = true;
  try { items.value = await adminService.listGallery(); }
  catch (e) { toast.error(apiErrorMessage(e)); }
  finally { loading.value = false; }
}

function openUpload() {
  modal.error = '';
  modal.form = { url: '', alt: '', category: '', sortOrder: items.value.length ? Math.max(...items.value.map((g) => g.sortOrder || 0)) + 1 : 0 };
  modal.open = true;
}
async function add() {
  modal.error = '';
  if (!modal.form.url) { modal.error = 'Upload a photo (or paste a URL) first.'; return; }
  saving.value = true;
  try {
    await adminService.createGalleryImage({
      url: modal.form.url, alt: modal.form.alt || null, category: modal.form.category || null,
      sortOrder: Number(modal.form.sortOrder) || 0, isActive: true,
    });
    toast.success('Photo added to the gallery.');
    modal.form = { url: '', alt: '', category: modal.form.category, sortOrder: (Number(modal.form.sortOrder) || 0) + 1 };
    items.value = await adminService.listGallery();
    site.load(true);
  } catch (e) { modal.error = apiErrorMessage(e); }
  finally { saving.value = false; }
}
async function remove(g) {
  if (!window.confirm('Remove this photo from the gallery?')) return;
  try {
    await adminService.deleteGalleryImage(g.id);
    items.value = items.value.filter((x) => x.id !== g.id);
    toast.success('Photo removed.');
    site.load(true);
  } catch (e) { toast.error(apiErrorMessage(e)); }
}

onMounted(load);
</script>

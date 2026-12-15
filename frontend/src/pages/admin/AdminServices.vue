<template>
  <div class="space-y-5">
    <!-- Top bar -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="font-raleway text-[14px] text-ink/70">
        Organise your menu into categories, manage prices, durations and photos. Deactivated items stay in history but disappear from the website.
      </p>
      <div class="flex gap-2">
        <button type="button" class="btn-outline !px-4 !py-2.5 !text-[12px]" @click="openCategoryModal()">+ Category</button>
        <button type="button" class="btn-primary !px-4 !py-2.5 !text-[12px]" @click="openServiceModal()">+ New Service</button>
      </div>
    </div>

    <!-- Skeletons -->
    <div v-if="loading" class="space-y-4" aria-hidden="true">
      <div v-for="i in 2" :key="i" class="h-[220px] animate-pulse rounded-[10px] bg-white"></div>
    </div>

    <!-- Categories -->
    <template v-else>
      <section v-for="cat in categories" :key="cat.id" class="overflow-hidden rounded-[10px] border border-black/5 bg-white">
        <header class="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 bg-cream/50 px-5 py-3.5">
          <div class="flex items-center gap-3">
            <h2 class="font-nixie text-[18px] font-semibold text-charcoal">{{ cat.name }}</h2>
            <span v-if="!cat.isActive" class="rounded-full bg-[#EFEFEF] px-2 py-0.5 font-raleway text-[10.5px] font-bold uppercase text-ink/60">Hidden</span>
            <span class="font-raleway text-[12.5px] text-ink/55">{{ cat.services.length }} service{{ cat.services.length === 1 ? '' : 's' }}</span>
          </div>
          <div class="flex gap-2">
            <button type="button" class="adm-mini" @click="openServiceModal(null, cat.id)">+ Service</button>
            <button type="button" class="adm-mini" @click="openCategoryModal(cat)">Edit</button>
            <button type="button" class="adm-mini !text-[#96463c]" @click="removeCategory(cat)">Delete</button>
          </div>
        </header>

        <div class="overflow-x-auto" v-if="cat.services.length">
          <table class="w-full min-w-[860px]">
            <thead class="border-b border-black/5">
              <tr>
                <th class="table-th">Service</th>
                <th class="table-th">Price</th>
                <th class="table-th">Duration</th>
                <th class="table-th">Buffer</th>
                <th class="table-th">Flags</th>
                <th class="table-th">Booked</th>
                <th class="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-black/5">
              <tr v-for="s in cat.services" :key="s.id" :class="s.isActive ? '' : 'opacity-55'">
                <td class="table-td">
                  <div class="flex items-center gap-3">
                    <img v-if="s.imageUrl" :src="assetUrl(s.imageUrl)" alt="" class="h-11 w-11 shrink-0 rounded-[6px] object-cover" />
                    <div class="min-w-0">
                      <p class="font-semibold text-charcoal">{{ s.name }}</p>
                      <p class="max-w-[340px] truncate text-[12.5px] text-ink/60">{{ s.description }}</p>
                    </div>
                  </div>
                </td>
                <td class="table-td font-semibold">{{ money(s.price) }}</td>
                <td class="table-td">{{ s.durationMinutes }} min</td>
                <td class="table-td">{{ s.bufferMinutes ?? 'Default' }}</td>
                <td class="table-td">
                  <div class="flex flex-wrap gap-1.5">
                    <span v-if="s.isFeatured" class="rounded-full bg-peach/70 px-2 py-0.5 font-raleway text-[10.5px] font-bold uppercase text-charcoal">Featured</span>
                    <span v-if="!s.isActive" class="rounded-full bg-[#EFEFEF] px-2 py-0.5 font-raleway text-[10.5px] font-bold uppercase text-ink/60">Inactive</span>
                  </div>
                </td>
                <td class="table-td">{{ s._count?.appointments ?? 0 }}</td>
                <td class="table-td text-right">
                  <div class="flex justify-end gap-1.5">
                    <button type="button" class="adm-mini" @click="openServiceModal(s, cat.id)">Edit</button>
                    <button type="button" class="adm-mini !text-[#96463c]" @click="toggleServiceActive(s)">{{ s.isActive ? 'Deactivate' : 'Activate' }}</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="px-5 py-8 text-center font-raleway text-[13.5px] text-ink/55">No services in this category yet.</p>
      </section>

      <div v-if="!categories.length" class="rounded-[10px] border border-black/5 bg-white p-10 text-center">
        <p class="font-nixie text-[18px] text-charcoal">No categories yet</p>
        <p class="mt-1 font-raleway text-[13.5px] text-ink/60">Create your first category, then add services to it.</p>
      </div>
    </template>

    <!-- ═══ Service modal ═══ -->
    <BaseModal :open="svcModal.open" :title="svcModal.id ? 'Edit service' : 'New service'" wide @close="svcModal.open = false">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="sm:col-span-2">
          <label class="input-label" for="sv-name">Service name *</label>
          <input id="sv-name" v-model.trim="svcModal.form.name" type="text" class="input-field" placeholder="e.g. Balayage Package" />
        </div>
        <div>
          <label class="input-label" for="sv-cat">Category *</label>
          <select id="sv-cat" v-model="svcModal.form.categoryId" class="input-field">
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="input-label" for="sv-price">Price (₹) *</label>
            <input id="sv-price" v-model.number="svcModal.form.price" type="number" min="0" step="50" class="input-field" />
          </div>
          <div>
            <label class="input-label" for="sv-dur">Duration (min) *</label>
            <input id="sv-dur" v-model.number="svcModal.form.durationMinutes" type="number" min="5" step="5" class="input-field" />
          </div>
        </div>
        <div class="sm:col-span-2">
          <label class="input-label" for="sv-desc">Description *</label>
          <textarea id="sv-desc" v-model.trim="svcModal.form.description" rows="3" maxlength="600" class="input-field resize-y" placeholder="Short, friendly description shown on the services page and booking step."></textarea>
        </div>
        <div>
          <label class="input-label" for="sv-buffer">Buffer after (min) <span class="font-normal normal-case text-ink/50">— blank = salon default</span></label>
          <input id="sv-buffer" v-model.number="svcModal.form.bufferMinutes" type="number" min="0" max="120" step="5" class="input-field" placeholder="Default" />
        </div>
        <div>
          <label class="input-label" for="sv-sort">Sort order</label>
          <input id="sv-sort" v-model.number="svcModal.form.sortOrder" type="number" min="0" class="input-field" />
        </div>
        <div class="sm:col-span-2">
          <ImageUploadField v-model="svcModal.form.imageUrl" label="Service photo" />
        </div>
        <div class="flex flex-wrap gap-5 sm:col-span-2">
          <label class="inline-flex cursor-pointer items-center gap-2 font-raleway text-[14px] text-charcoal">
            <input v-model="svcModal.form.isActive" type="checkbox" class="h-4 w-4 accent-[#A0886D]" /> Active (visible on website)
          </label>
          <label class="inline-flex cursor-pointer items-center gap-2 font-raleway text-[14px] text-charcoal">
            <input v-model="svcModal.form.isFeatured" type="checkbox" class="h-4 w-4 accent-[#A0886D]" /> Featured on homepage
          </label>
        </div>
      </div>
      <p v-if="svcModal.error" class="mt-3 rounded-[6px] border border-[#e5c5c1] bg-[#F7E8E6] px-3 py-2 font-raleway text-[13px] text-[#96463c]">{{ svcModal.error }}</p>
      <template #footer>
        <button type="button" class="btn-outline !px-4 !py-2.5 !text-[12px]" :disabled="saving" @click="svcModal.open = false">Cancel</button>
        <button type="button" class="btn-primary !px-5 !py-2.5 !text-[12px]" :disabled="saving" @click="saveService">{{ saving ? 'Saving…' : svcModal.id ? 'Save changes' : 'Create service' }}</button>
      </template>
    </BaseModal>

    <!-- ═══ Category modal ═══ -->
    <BaseModal :open="catModal.open" :title="catModal.id ? 'Edit category' : 'New category'" @close="catModal.open = false">
      <div class="space-y-4">
        <div>
          <label class="input-label" for="ct-name">Category name *</label>
          <input id="ct-name" v-model.trim="catModal.form.name" type="text" class="input-field" placeholder="e.g. Bridal & Occasion" />
        </div>
        <div>
          <label class="input-label" for="ct-desc">Description</label>
          <textarea id="ct-desc" v-model.trim="catModal.form.description" rows="2" maxlength="300" class="input-field resize-y" placeholder="Shown under the category heading on the services page."></textarea>
        </div>
        <div>
          <label class="input-label" for="ct-sort">Sort order</label>
          <input id="ct-sort" v-model.number="catModal.form.sortOrder" type="number" min="0" class="input-field" />
        </div>
        <label class="inline-flex cursor-pointer items-center gap-2 font-raleway text-[14px] text-charcoal">
          <input v-model="catModal.form.isActive" type="checkbox" class="h-4 w-4 accent-[#A0886D]" /> Active (visible on website)
        </label>
      </div>
      <p v-if="catModal.error" class="mt-3 rounded-[6px] border border-[#e5c5c1] bg-[#F7E8E6] px-3 py-2 font-raleway text-[13px] text-[#96463c]">{{ catModal.error }}</p>
      <template #footer>
        <button type="button" class="btn-outline !px-4 !py-2.5 !text-[12px]" :disabled="saving" @click="catModal.open = false">Cancel</button>
        <button type="button" class="btn-primary !px-5 !py-2.5 !text-[12px]" :disabled="saving" @click="saveCategory">{{ saving ? 'Saving…' : catModal.id ? 'Save changes' : 'Create category' }}</button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue';
import adminService from '@/services/admin.service.js';
import { apiErrorMessage, apiFieldErrors, assetUrl } from '@/services/api.js';
import { useToast } from '@/composables/useToast.js';
import { formatMoney } from '@/utils/format.js';
import BaseModal from '@/components/ui/BaseModal.vue';
import ImageUploadField from '@/components/admin/ImageUploadField.vue';

const toast = useToast();
const categories = ref([]);
const loading = ref(true);
const saving = ref(false);
const money = (n) => formatMoney(n, '₹');

const svcModal = reactive({ open: false, id: null, error: '', form: {} });
const catModal = reactive({ open: false, id: null, error: '', form: {} });

async function load() {
  loading.value = true;
  try { categories.value = await adminService.listServices(); }
  catch (e) { toast.error(apiErrorMessage(e)); }
  finally { loading.value = false; }
}

/* ── services ── */
function openServiceModal(s, categoryId) {
  svcModal.error = '';
  svcModal.id = s?.id || null;
  svcModal.form = s
    ? { name: s.name, categoryId: s.categoryId, price: Number(s.price), durationMinutes: s.durationMinutes, description: s.description, bufferMinutes: s.bufferMinutes ?? null, imageUrl: s.imageUrl || '', isActive: s.isActive, isFeatured: s.isFeatured, sortOrder: s.sortOrder }
    : { name: '', categoryId: categoryId || categories.value[0]?.id || '', price: 0, durationMinutes: 45, description: '', bufferMinutes: null, imageUrl: '', isActive: true, isFeatured: false, sortOrder: 0 };
  svcModal.open = true;
}
async function saveService() {
  const f = svcModal.form;
  if (!f.name || f.name.length < 2) { svcModal.error = 'Please enter a service name.'; return; }
  if (!f.categoryId) { svcModal.error = 'Please choose a category.'; return; }
  if (!f.description || f.description.length < 5) { svcModal.error = 'Please add a short description (at least 5 characters).'; return; }
  if (f.price == null || f.price < 0) { svcModal.error = 'Price must be 0 or more.'; return; }
  if (!f.durationMinutes || f.durationMinutes < 5) { svcModal.error = 'Duration must be at least 5 minutes.'; return; }
  saving.value = true;
  svcModal.error = '';
  const payload = {
    name: f.name, categoryId: f.categoryId, description: f.description, price: Number(f.price),
    durationMinutes: Number(f.durationMinutes), bufferMinutes: f.bufferMinutes === '' || f.bufferMinutes == null ? null : Number(f.bufferMinutes),
    imageUrl: f.imageUrl || null, isActive: !!f.isActive, isFeatured: !!f.isFeatured, sortOrder: Number(f.sortOrder) || 0,
  };
  try {
    if (svcModal.id) await adminService.updateService(svcModal.id, payload);
    else await adminService.createService(payload);
    svcModal.open = false;
    toast.success(svcModal.id ? 'Service updated.' : 'Service created.');
    await load();
  } catch (e) {
    const fe = apiFieldErrors(e);
    svcModal.error = Object.values(fe)[0] || apiErrorMessage(e);
  } finally { saving.value = false; }
}
async function toggleServiceActive(s) {
  try {
    await adminService.updateService(s.id, { isActive: !s.isActive });
    toast.success(s.isActive ? 'Service hidden from website.' : 'Service is live again.');
    await load();
  } catch (e) { toast.error(apiErrorMessage(e)); }
}

/* ── categories ── */
function openCategoryModal(cat) {
  catModal.error = '';
  catModal.id = cat?.id || null;
  catModal.form = cat
    ? { name: cat.name, description: cat.description || '', sortOrder: cat.sortOrder, isActive: cat.isActive }
    : { name: '', description: '', sortOrder: 0, isActive: true };
  catModal.open = true;
}
async function saveCategory() {
  const f = catModal.form;
  if (!f.name || f.name.length < 2) { catModal.error = 'Please enter a category name.'; return; }
  saving.value = true;
  catModal.error = '';
  try {
    const payload = { name: f.name, description: f.description || null, sortOrder: Number(f.sortOrder) || 0, isActive: !!f.isActive };
    if (catModal.id) await adminService.updateCategory(catModal.id, payload);
    else await adminService.createCategory(payload);
    catModal.open = false;
    toast.success(catModal.id ? 'Category updated.' : 'Category created.');
    await load();
  } catch (e) {
    const fe = apiFieldErrors(e);
    catModal.error = Object.values(fe)[0] || apiErrorMessage(e);
  } finally { saving.value = false; }
}
async function removeCategory(cat) {
  if (!window.confirm(`Delete “${cat.name}”? Services inside must be moved or deactivated first.`)) return;
  try {
    await adminService.deleteCategory(cat.id);
    toast.success('Category removed.');
    await load();
  } catch (e) { toast.error(apiErrorMessage(e)); }
}

onMounted(load);
</script>

<style scoped>
.adm-mini { @apply rounded-[6px] border border-black/10 px-2.5 py-1.5 font-raleway text-[12px] font-semibold text-charcoal transition-colors hover:border-taupe hover:bg-peach/30; }
</style>

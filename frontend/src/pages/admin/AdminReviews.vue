<template>
  <div class="space-y-5">
    <!-- Tabs -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex gap-1 rounded-[8px] border border-black/10 bg-white p-1">
        <button
          v-for="t in tabs" :key="t.key" type="button"
          class="rounded-[6px] px-4 py-2 font-raleway text-[13px] font-semibold transition-colors"
          :class="tab === t.key ? 'bg-charcoal text-white' : 'text-ink hover:bg-cream'"
          @click="tab = t.key"
        >{{ t.label }} <span class="ml-1 opacity-70">{{ t.count() }}</span></button>
      </div>
      <p class="font-raleway text-[13px] text-ink/60">Verified reviews come from customers of completed appointments. Showcase reviews are curated highlights shown on the website.</p>
    </div>

    <div v-if="loading" class="space-y-3" aria-hidden="true"><div v-for="i in 4" :key="i" class="h-[96px] animate-pulse rounded-[10px] bg-white"></div></div>

    <template v-else>
      <div v-if="filtered.length" class="space-y-3">
        <article v-for="r in filtered" :key="r.id" class="rounded-[10px] border border-black/5 bg-white p-5" :class="r.isApproved ? '' : 'border-l-4 border-l-[#ecd9ae]'">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <!-- stars -->
                <span class="flex items-center gap-0.5" :aria-label="`${r.rating} out of 5 stars`">
                  <svg v-for="s in 5" :key="s" class="h-[15px] w-[15px]" :class="s <= r.rating ? 'text-[#c9962c]' : 'text-black/15'" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17l-5.6 3 1.1-6.3L2.9 9.3l6.3-.9z"/></svg>
                </span>
                <h3 class="font-raleway text-[15px] font-semibold text-charcoal">{{ r.authorName || r.appointment?.customer?.name || 'Customer' }}</h3>
                <span v-if="r.isShowcase" class="rounded-full bg-peach/70 px-2 py-0.5 font-raleway text-[10.5px] font-bold uppercase tracking-[0.04em] text-charcoal">Showcase</span>
                <span v-else class="rounded-full bg-sage/40 px-2 py-0.5 font-raleway text-[10.5px] font-bold uppercase tracking-[0.04em] text-charcoal">Verified</span>
                <span v-if="r.appointment?.reference" class="font-raleway text-[12px] text-ink/50">{{ r.appointment.reference }}</span>
              </div>
              <p class="mt-2 max-w-[720px] font-raleway text-[14.5px] leading-relaxed text-ink">{{ r.comment }}</p>
              <p class="mt-1.5 font-raleway text-[12px] text-ink/50">{{ formatDate(r.createdAt) }}</p>
            </div>
            <div class="flex shrink-0 flex-wrap gap-2">
              <button v-if="!r.isShowcase" type="button" class="adm-mini" :class="r.isApproved ? '' : '!border-[#4d7a4a] !text-[#3d6b3a]'" @click="toggle(r, 'isApproved')">
                {{ r.isApproved ? 'Unpublish' : 'Approve & publish' }}
              </button>
              <button type="button" class="adm-mini" :class="r.isShowcase ? '!border-taupe !bg-peach/30' : ''" @click="toggle(r, 'isShowcase')">
                {{ r.isShowcase ? 'Remove showcase' : 'Make showcase' }}
              </button>
              <button type="button" class="adm-mini !text-[#96463c]" @click="remove(r)">Delete</button>
            </div>
          </div>
        </article>
      </div>

      <div v-else class="rounded-[10px] border border-dashed border-black/15 bg-white px-6 py-16 text-center">
        <p class="font-nixie text-[18px] text-charcoal">No reviews here yet</p>
        <p class="mt-1 font-raleway text-[13.5px] text-ink/60">Customers can submit a review after a completed appointment via the Manage Booking page.</p>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import adminService from '@/services/admin.service.js';
import { apiErrorMessage } from '@/services/api.js';
import { useToast } from '@/composables/useToast.js';

const toast = useToast();
const items = ref([]);
const loading = ref(true);
const tab = ref('all');

const tabs = computed(() => [
  { key: 'all', label: 'All', count: () => items.value.length },
  { key: 'pending', label: 'Pending', count: () => items.value.filter((r) => !r.isApproved && !r.isShowcase).length },
  { key: 'published', label: 'Published', count: () => items.value.filter((r) => r.isApproved).length },
  { key: 'showcase', label: 'Showcase', count: () => items.value.filter((r) => r.isShowcase).length },
]);
const filtered = computed(() => {
  if (tab.value === 'pending') return items.value.filter((r) => !r.isApproved && !r.isShowcase);
  if (tab.value === 'published') return items.value.filter((r) => r.isApproved);
  if (tab.value === 'showcase') return items.value.filter((r) => r.isShowcase);
  return items.value;
});

const formatDate = (v) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(v));

async function load() {
  loading.value = true;
  try { items.value = await adminService.listReviews(); }
  catch (e) { toast.error(apiErrorMessage(e)); }
  finally { loading.value = false; }
}
async function toggle(r, key) {
  try {
    const updated = await adminService.updateReview(r.id, { [key]: !r[key] });
    Object.assign(r, updated);
    toast.success('Review updated.');
  } catch (e) { toast.error(apiErrorMessage(e)); }
}
async function remove(r) {
  if (!window.confirm('Delete this review permanently?')) return;
  try {
    await adminService.deleteReview(r.id);
    items.value = items.value.filter((x) => x.id !== r.id);
    toast.success('Review deleted.');
  } catch (e) { toast.error(apiErrorMessage(e)); }
}

onMounted(load);
</script>

<style scoped>
.adm-mini { @apply rounded-[6px] border border-black/10 px-2.5 py-1.5 font-raleway text-[12px] font-semibold text-charcoal transition-colors hover:border-taupe hover:bg-peach/30; }
</style>

<template>
  <div class="space-y-5">
    <!-- Intro + retry all -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="font-raleway text-[14px] leading-relaxed text-ink/70">
        Every booking, status change, reschedule and cancellation queues a WhatsApp message to the salon number.
        Messages retry automatically with backoff; failed ones can be retried by hand here.
      </p>
      <button type="button" class="btn-primary !px-4 !py-2.5 !text-[12px]" :disabled="working" @click="retryAll">{{ working ? 'Retrying…' : 'Retry all failed' }}</button>
    </div>

    <!-- Filters -->
    <div class="flex flex-wrap gap-1.5">
      <button
        v-for="f in filters" :key="f.key" type="button"
        class="rounded-full border px-3.5 py-1.5 font-raleway text-[12.5px] font-semibold transition-colors"
        :class="status === f.key ? 'border-charcoal bg-charcoal text-white' : 'border-black/10 bg-white text-ink hover:border-taupe'"
        @click="setStatus(f.key)"
      >{{ f.label }}</button>
    </div>

    <div class="overflow-hidden rounded-[10px] border border-black/5 bg-white">
      <div v-if="loading" class="space-y-3 p-5" aria-hidden="true"><div v-for="i in 4" :key="i" class="h-[64px] animate-pulse rounded bg-black/5"></div></div>

      <div v-else-if="items.length" class="divide-y divide-black/5">
        <div v-for="n in items" :key="n.id" class="px-5 py-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-raleway text-[14px] font-semibold text-charcoal">{{ label(n.type) }}</span>
                <span class="rounded-full px-2 py-0.5 font-raleway text-[10.5px] font-bold uppercase" :class="cls(n.status)">{{ n.status }}</span>
                <span v-if="n.appointmentRef" class="font-raleway text-[12px] text-ink/55">{{ n.appointmentRef }}</span>
                <span class="font-raleway text-[12px] text-ink/45">· {{ fmt(n.createdAt) }}</span>
              </div>
              <p v-if="n.lastError" class="mt-1.5 rounded-[6px] bg-[#F7E8E6] px-2.5 py-1.5 font-raleway text-[12.5px] text-[#96463c]">{{ n.lastError }} <span class="text-ink/50">({{ n.attempts }} attempt{{ n.attempts === 1 ? '' : 's' }})</span></p>
              <p v-else-if="n.status === 'SENT'" class="mt-1 font-raleway text-[12.5px] text-ink/55">Delivered {{ fmt(n.sentAt) }} · {{ n.attempts }} attempt{{ n.attempts === 1 ? '' : 's' }}</p>
              <details class="mt-2">
                <summary class="cursor-pointer font-raleway text-[12.5px] font-semibold text-taupe">View message</summary>
                <pre class="mt-2 max-h-[220px] overflow-auto whitespace-pre-wrap rounded-[8px] bg-cream p-3.5 font-raleway text-[12.5px] leading-relaxed text-ink">{{ n.renderedText }}</pre>
              </details>
            </div>
            <button v-if="n.status === 'FAILED'" type="button" class="adm-mini shrink-0" :disabled="working" @click="retry(n)">Retry</button>
          </div>
        </div>
      </div>

      <div v-else class="px-6 py-16 text-center">
        <p class="font-nixie text-[18px] text-charcoal">No notifications{{ status !== 'ALL' ? ' with this status' : ' yet' }}</p>
        <p class="mt-1 font-raleway text-[13.5px] text-ink/60">Messages are queued automatically as bookings come in.</p>
      </div>

      <div v-if="pages > 1" class="flex items-center justify-between border-t border-black/5 px-5 py-3">
        <p class="font-raleway text-[13px] text-ink/60">Page {{ page }} of {{ pages }} · {{ total }} total</p>
        <div class="flex gap-2">
          <button type="button" class="adm-mini" :disabled="page <= 1" @click="go(page - 1)">← Prev</button>
          <button type="button" class="adm-mini" :disabled="page >= pages" @click="go(page + 1)">Next →</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import adminService from '@/services/admin.service.js';
import { apiErrorMessage } from '@/services/api.js';
import { useToast } from '@/composables/useToast.js';

const toast = useToast();
const items = ref([]);
const total = ref(0);
const page = ref(1);
const pages = ref(1);
const status = ref('ALL');
const loading = ref(true);
const working = ref(false);

const filters = [
  { key: 'ALL', label: 'All' }, { key: 'FAILED', label: 'Failed' }, { key: 'PENDING', label: 'Pending' }, { key: 'SENT', label: 'Sent' }, { key: 'SKIPPED', label: 'Simulated' },
];
const label = (t) => ({ NEW_BOOKING: 'New booking', BOOKING_CONFIRMED: 'Booking confirmed', BOOKING_CANCELLED: 'Booking cancelled', BOOKING_REJECTED: 'Booking rejected', BOOKING_COMPLETED: 'Booking completed', BOOKING_NO_SHOW: 'No-show', BOOKING_RESCHEDULED: 'Booking rescheduled' }[t] || t);
const cls = (s) => ({ SENT: 'bg-[#E9F2E7] text-[#3d6b3a]', PENDING: 'bg-[#FFF3DC] text-[#8a5b12]', FAILED: 'bg-[#F7E8E6] text-[#96463c]', SKIPPED: 'bg-[#EFEFEF] text-[#555]' }[s] || 'bg-cream text-ink');
const fmt = (v) => (v ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(v)) : '');

async function load() {
  loading.value = true;
  try {
    const res = await adminService.listNotifications({ status: status.value, page: page.value, limit: 20 });
    items.value = res.items; total.value = res.total; pages.value = res.pages;
  } catch (e) { toast.error(apiErrorMessage(e)); }
  finally { loading.value = false; }
}
function setStatus(s) { status.value = s; page.value = 1; load(); }
function go(p) { page.value = p; load(); }
async function retry(n) {
  working.value = true;
  try {
    const res = await adminService.retryNotification(n.id);
    toast.success(`Retry complete — status: ${String(res.status).toLowerCase()}.`);
    await load();
  } catch (e) { toast.error(apiErrorMessage(e)); }
  finally { working.value = false; }
}
async function retryAll() {
  working.value = true;
  try {
    const res = await adminService.retryAllNotifications();
    toast.success(`Processed ${res.processed} queued notification${res.processed === 1 ? '' : 's'}.`);
    await load();
  } catch (e) { toast.error(apiErrorMessage(e)); }
  finally { working.value = false; }
}

onMounted(load);
</script>

<style scoped>
.adm-mini { @apply rounded-[6px] border border-black/10 px-2.5 py-1.5 font-raleway text-[12px] font-semibold text-charcoal transition-colors hover:border-taupe hover:bg-peach/30 disabled:opacity-40; }
</style>

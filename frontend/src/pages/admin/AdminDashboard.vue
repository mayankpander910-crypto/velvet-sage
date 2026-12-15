<template>
  <div class="space-y-5">
    <!-- Loading skeleton -->
    <template v-if="loading">
      <div class="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4" aria-hidden="true">
        <div v-for="i in 4" :key="i" class="h-[104px] animate-pulse rounded-[10px] bg-white"></div>
      </div>
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div class="h-[320px] animate-pulse rounded-[10px] bg-white lg:col-span-2"></div>
        <div class="h-[320px] animate-pulse rounded-[10px] bg-white"></div>
      </div>
    </template>

    <template v-else-if="data">
      <!-- ── Greeting / quick action ── -->
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-[10px] bg-charcoal px-5 py-4 text-white">
        <div>
          <p class="font-nixie text-[18px] font-semibold md:text-[20px]">Good {{ partOfDay }}, {{ firstName }}.</p>
          <p class="mt-0.5 font-raleway text-[13.5px] text-white/65">
            {{ data.stats.today }} appointment{{ data.stats.today === 1 ? '' : 's' }} on the books today
            <template v-if="data.stats.pending"> · {{ data.stats.pending }} awaiting confirmation</template>.
          </p>
        </div>
        <router-link :to="{ path: '/admin/bookings', query: { status: 'PENDING' } }" class="inline-flex items-center gap-2 rounded-[6px] bg-peach px-4 py-2.5 font-raleway text-[12.5px] font-bold uppercase tracking-[0.08em] text-charcoal transition-colors hover:bg-coral">
          Review pending
          <span v-if="data.stats.pending" class="rounded-full bg-charcoal px-2 py-0.5 text-[11px] font-bold text-white">{{ data.stats.pending }}</span>
        </router-link>
      </div>

      <!-- ── Stat cards ── -->
      <div class="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <div v-for="c in statCards" :key="c.label" class="rounded-[10px] border border-black/5 bg-white p-4 md:p-5">
          <div class="flex items-center justify-between">
            <p class="font-raleway text-[11.5px] font-bold uppercase tracking-[0.1em] text-ink/55">{{ c.label }}</p>
            <span class="flex h-8 w-8 items-center justify-center rounded-full" :class="c.tint" v-html="c.icon"></span>
          </div>
          <p class="mt-2.5 font-nixie text-[26px] font-semibold leading-none text-charcoal md:text-[30px]">{{ c.value }}</p>
          <p class="mt-1.5 font-raleway text-[12.5px] text-ink/65">{{ c.hint }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <!-- ── Today's schedule ── -->
        <section class="rounded-[10px] border border-black/5 bg-white lg:col-span-2">
          <header class="flex items-center justify-between border-b border-black/5 px-5 py-3.5">
            <h2 class="font-nixie text-[17px] font-semibold text-charcoal">Today’s Schedule</h2>
            <span class="font-raleway text-[13px] text-ink/60">{{ niceToday }}</span>
          </header>
          <div v-if="data.todayAppointments.length" class="divide-y divide-black/5">
            <div v-for="a in data.todayAppointments" :key="a.id" class="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 md:flex-nowrap">
              <div class="w-[92px] shrink-0">
                <p class="font-raleway text-[15px] font-bold text-charcoal">{{ minutes(a.startMinute) }}</p>
                <p class="font-raleway text-[11.5px] text-ink/55">{{ a.durationMinutes }} min</p>
              </div>
              <div class="min-w-0 flex-1">
                <p class="truncate font-raleway text-[14.5px] font-semibold text-charcoal">{{ a.customerName }}</p>
                <p class="truncate font-raleway text-[13px] text-ink/70">{{ a.services.map((s) => s.name).join(' + ') }} · {{ a.staff?.name || 'Any stylist' }}</p>
              </div>
              <span class="rounded-full border px-2.5 py-1 font-raleway text-[11px] font-bold uppercase tracking-[0.06em]" :class="statusCls(a.status)">{{ statusLabel(a.status) }}</span>
              <router-link :to="{ path: '/admin/bookings', query: { open: a.id } }" class="rounded-[6px] border border-black/10 px-3 py-1.5 font-raleway text-[12px] font-semibold text-charcoal transition-colors hover:border-taupe hover:bg-peach/30">Open</router-link>
            </div>
          </div>
          <div v-else class="px-5 py-12 text-center">
            <p class="font-nixie text-[17px] text-ink">A quiet day at the studio</p>
            <p class="mt-1 font-raleway text-[13.5px] text-ink/60">No appointments scheduled for today.</p>
          </div>
        </section>

        <!-- ── Revenue by month ── -->
        <section class="rounded-[10px] border border-black/5 bg-white">
          <header class="flex items-center justify-between border-b border-black/5 px-5 py-3.5">
            <h2 class="font-nixie text-[17px] font-semibold text-charcoal">Revenue · 6 months</h2>
            <span class="font-raleway text-[13px] font-semibold text-charcoal">{{ data.stats.revenueLabel }}</span>
          </header>
          <div class="px-5 py-5">
            <div v-if="bars.length" class="flex h-[170px] items-end gap-2.5" role="img" aria-label="Monthly confirmed and completed revenue for the last six months">
              <div v-for="b in bars" :key="b.month" class="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span class="font-raleway text-[10.5px] font-semibold text-ink/60 opacity-0 transition-opacity group-hover:opacity-100">{{ shortMoney(b.amount) }}</span>
                <div class="w-full rounded-t-[4px] bg-sage/70 transition-colors group-hover:bg-taupe" :style="{ height: b.height + '%' }" :title="`${b.label}: ${shortMoney(b.amount)}`"></div>
                <span class="font-raleway text-[11px] text-ink/60">{{ b.label }}</span>
              </div>
            </div>
            <p v-else class="py-10 text-center font-raleway text-[13.5px] text-ink/55">No revenue recorded yet.</p>
          </div>
        </section>
      </div>

      <!-- ── Recent activity ── -->
      <section class="rounded-[10px] border border-black/5 bg-white">
        <header class="flex items-center justify-between border-b border-black/5 px-5 py-3.5">
          <h2 class="font-nixie text-[17px] font-semibold text-charcoal">Recent Activity</h2>
          <router-link to="/admin/bookings" class="font-raleway text-[13px] font-semibold text-taupe underline-offset-2 hover:underline">All bookings →</router-link>
        </header>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[720px]">
            <thead class="border-b border-black/5 bg-cream/60">
              <tr>
                <th class="table-th">Ref</th>
                <th class="table-th">Customer</th>
                <th class="table-th">Service</th>
                <th class="table-th">Appointment</th>
                <th class="table-th">Stylist</th>
                <th class="table-th">Total</th>
                <th class="table-th">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-black/5">
              <tr v-for="a in data.recent" :key="a.id" class="transition-colors hover:bg-cream/50">
                <td class="table-td font-semibold text-charcoal">{{ a.reference }}</td>
                <td class="table-td">{{ a.customerName }}</td>
                <td class="table-td max-w-[220px] truncate">{{ a.services.map((s) => s.name).join(', ') }}</td>
                <td class="table-td whitespace-nowrap">{{ a.dateLabel }} · {{ a.timeLabel }}</td>
                <td class="table-td">{{ a.staff?.name || '—' }}</td>
                <td class="table-td font-semibold">{{ a.totalLabel }}</td>
                <td class="table-td"><span class="rounded-full border px-2.5 py-1 font-raleway text-[11px] font-bold uppercase tracking-[0.06em]" :class="statusCls(a.status)">{{ statusLabel(a.status) }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <!-- Error -->
    <div v-else class="rounded-[10px] border border-[#e5c5c1] bg-[#FBEFED] p-6 text-center">
      <p class="font-raleway text-[14.5px] text-[#8a3f35]">{{ error || 'Could not load the dashboard.' }}</p>
      <button class="btn-primary mt-4 !text-[13px]" @click="load">Try again</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import adminService from '@/services/admin.service.js';
import { apiErrorMessage } from '@/services/api.js';
import { useAuthStore } from '@/stores/auth.store.js';
import { useAdminBadges } from '@/composables/useAdminBadges.js';
import { minutesTo12h, STATUS_META } from '@/utils/format.js';

const auth = useAuthStore();
const badges = useAdminBadges();
const data = ref(null);
const loading = ref(true);
const error = ref('');

const firstName = computed(() => (auth.user?.name || 'there').split(' ')[0]);
const partOfDay = computed(() => {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
});
const niceToday = computed(() => data.value?.today ? new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${data.value.today}T00:00:00Z`)) : '');
const minutes = (m) => minutesTo12h(m);
const statusLabel = (s) => STATUS_META[s]?.label || s;
const statusCls = (s) => STATUS_META[s]?.cls || 'bg-cream text-ink border-black/10';

const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" class="h-4 w-4">${d}</svg>`;
const statCards = computed(() => {
  if (!data.value) return [];
  const s = data.value.stats;
  return [
    { label: 'Total bookings', value: s.total, hint: `${s.upcoming} upcoming`, tint: 'bg-peach/60 text-charcoal', icon: ic('<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>') },
    { label: 'Pending', value: s.pending, hint: 'Awaiting confirmation', tint: 'bg-[#FFF3DC] text-[#8a5b12]', icon: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>') },
    { label: 'Confirmed', value: s.confirmed, hint: `${s.completed} completed`, tint: 'bg-sage/50 text-charcoal', icon: ic('<path d="M5 13l4 4L19 7"/>') },
    { label: 'Revenue', value: s.revenueLabel, hint: 'Confirmed + completed', tint: 'bg-blush/40 text-charcoal', icon: ic('<path d="M6 4h12M6 8.5h12M9.5 4c5.5 0 5.5 8 0 8H7l7 8"/>') },
  ];
});

const bars = computed(() => {
  const rows = data.value?.revenueByMonth || [];
  if (!rows.length) return [];
  const max = Math.max(...rows.map((r) => r.amount), 1);
  return rows.map((r) => ({
    month: r.month,
    amount: r.amount,
    height: Math.max(Math.round((r.amount / max) * 100), r.amount > 0 ? 6 : 1),
    label: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(new Date(`${r.month}-01T00:00:00Z`)),
  }));
});
const shortMoney = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

async function load() {
  loading.value = true;
  error.value = '';
  try {
    data.value = await adminService.dashboard();
    badges.setFromDashboard(data.value);
  } catch (e) {
    error.value = apiErrorMessage(e);
  } finally {
    loading.value = false;
  }
}
onMounted(load);
</script>

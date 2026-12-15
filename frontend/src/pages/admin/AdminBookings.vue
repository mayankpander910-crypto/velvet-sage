<template>
  <div class="space-y-4">
    <!-- ── Filters ── -->
    <div class="rounded-[10px] border border-black/5 bg-white p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-end">
        <!-- Search -->
        <div class="flex-1">
          <label for="bk-q" class="input-label">Search</label>
          <div class="relative">
            <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
            <input id="bk-q" v-model.trim="filters.q" type="text" placeholder="Name, phone or reference…" class="input-field !pl-9" @keyup.enter="applyFilters" />
          </div>
        </div>
        <!-- Status -->
        <div class="w-full sm:w-[170px]">
          <label for="bk-status" class="input-label">Status</label>
          <select id="bk-status" v-model="filters.status" class="input-field !pr-8" @change="applyFilters">
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REJECTED">Rejected</option>
            <option value="NO_SHOW">No show</option>
          </select>
        </div>
        <!-- Date from -->
        <div class="w-full sm:w-[160px]">
          <label for="bk-from" class="input-label">From</label>
          <input id="bk-from" v-model="filters.from" type="date" class="input-field" @change="applyFilters" />
        </div>
        <!-- Date to -->
        <div class="w-full sm:w-[160px]">
          <label for="bk-to" class="input-label">To</label>
          <input id="bk-to" v-model="filters.to" type="date" class="input-field" @change="applyFilters" />
        </div>
        <div class="flex gap-2">
          <button type="button" class="btn-primary !px-4 !py-3 !text-[12px]" @click="applyFilters">Apply</button>
          <button type="button" class="btn-outline !px-4 !py-3 !text-[12px]" @click="resetFilters">Reset</button>
        </div>
      </div>
    </div>

    <!-- ── Table / cards ── -->
    <div class="overflow-hidden rounded-[10px] border border-black/5 bg-white">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 px-5 py-3.5">
        <h2 class="font-nixie text-[17px] font-semibold text-charcoal">
          Bookings <span class="ml-1 rounded-full bg-cream px-2.5 py-0.5 font-raleway text-[12px] font-semibold text-ink/70">{{ total }}</span>
        </h2>
        <button type="button" class="font-raleway text-[13px] font-semibold text-taupe underline-offset-2 hover:underline" :disabled="loading" @click="load">↻ Refresh</button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="space-y-3 p-5" aria-hidden="true">
        <div v-for="i in 5" :key="i" class="h-[62px] animate-pulse rounded-[8px] bg-black/5"></div>
      </div>

      <!-- Empty -->
      <div v-else-if="items.length === 0" class="px-6 py-16 text-center">
        <p class="font-nixie text-[18px] text-charcoal">No bookings match these filters</p>
        <p class="mt-1.5 font-raleway text-[13.5px] text-ink/60">Try widening the date range or clearing the search.</p>
        <button type="button" class="btn-outline mt-4 !text-[12px]" @click="resetFilters">Reset filters</button>
      </div>

      <!-- Desktop table -->
      <div v-else class="hidden overflow-x-auto md:block">
        <table class="w-full min-w-[980px]">
          <thead class="border-b border-black/5 bg-cream/60">
            <tr>
              <th class="table-th">Reference</th>
              <th class="table-th">Customer</th>
              <th class="table-th">Services</th>
              <th class="table-th">Date &amp; Time</th>
              <th class="table-th">Stylist</th>
              <th class="table-th">Total</th>
              <th class="table-th">Status</th>
              <th class="table-th text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-black/5">
            <tr v-for="a in items" :key="a.id" class="cursor-pointer transition-colors hover:bg-cream/60" @click="openDetail(a)">
              <td class="table-td font-semibold text-charcoal">{{ a.reference }}</td>
              <td class="table-td">
                <p class="font-semibold text-charcoal">{{ a.customerName }}</p>
                <p class="text-[12.5px] text-ink/60">{{ prettyPhone(a.customerPhone) }}</p>
              </td>
              <td class="table-td max-w-[230px]">
                <p class="truncate" :title="a.services.map((s) => s.name).join(', ')">{{ a.services.map((s) => s.name).join(', ') }}</p>
                <p class="text-[12.5px] text-ink/60">{{ a.durationMinutes }} min</p>
              </td>
              <td class="table-td whitespace-nowrap">
                <p class="font-semibold text-charcoal">{{ a.dateLabel }}</p>
                <p class="text-[12.5px] text-ink/60">{{ a.timeLabel }}</p>
              </td>
              <td class="table-td whitespace-nowrap">{{ a.staff?.name || 'No preference' }}</td>
              <td class="table-td whitespace-nowrap font-semibold">{{ a.totalLabel }}</td>
              <td class="table-td"><span class="whitespace-nowrap rounded-full border px-2.5 py-1 font-raleway text-[11px] font-bold uppercase tracking-[0.06em]" :class="statusCls(a.status)">{{ statusLabel(a.status) }}</span></td>
              <td class="table-td text-right" @click.stop>
                <button type="button" class="rounded-[6px] border border-black/10 px-3 py-1.5 font-raleway text-[12px] font-semibold text-charcoal transition-colors hover:border-taupe hover:bg-peach/30" @click="openDetail(a)">Manage</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Mobile cards -->
      <div v-if="!loading && items.length" class="divide-y divide-black/5 md:hidden">
        <button v-for="a in items" :key="a.id" type="button" class="block w-full px-4 py-4 text-left active:bg-cream" @click="openDetail(a)">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="font-raleway text-[15px] font-semibold text-charcoal">{{ a.customerName }}</p>
              <p class="font-raleway text-[12.5px] text-ink/60">{{ a.reference }} · {{ prettyPhone(a.customerPhone) }}</p>
            </div>
            <span class="shrink-0 rounded-full border px-2 py-0.5 font-raleway text-[10.5px] font-bold uppercase tracking-[0.05em]" :class="statusCls(a.status)">{{ statusLabel(a.status) }}</span>
          </div>
          <p class="mt-2 line-clamp-1 font-raleway text-[13.5px] text-ink">{{ a.services.map((s) => s.name).join(', ') }}</p>
          <p class="mt-1 font-raleway text-[13px] text-ink/70">{{ a.dateLabel }} · {{ a.timeLabel }} · {{ a.staff?.name || 'Any stylist' }} · <span class="font-semibold text-charcoal">{{ a.totalLabel }}</span></p>
        </button>
      </div>

      <!-- Pagination -->
      <div v-if="!loading && pages > 1" class="flex items-center justify-between border-t border-black/5 px-5 py-3">
        <p class="font-raleway text-[13px] text-ink/60">Page {{ page }} of {{ pages }}</p>
        <div class="flex gap-2">
          <button type="button" class="rounded-[6px] border border-black/10 px-3 py-1.5 font-raleway text-[12.5px] font-semibold disabled:opacity-40" :disabled="page <= 1" @click="goPage(page - 1)">← Prev</button>
          <button type="button" class="rounded-[6px] border border-black/10 px-3 py-1.5 font-raleway text-[12.5px] font-semibold disabled:opacity-40" :disabled="page >= pages" @click="goPage(page + 1)">Next →</button>
        </div>
      </div>
    </div>

    <!-- ══════════════ Detail drawer ══════════════ -->
    <teleport to="body">
      <div v-if="detail.open" class="fixed inset-0 z-[80] bg-black/45" @click="detail.open = false"></div>
      <aside
        class="fixed inset-y-0 right-0 z-[85] flex w-full max-w-[520px] flex-col bg-white shadow-2xl transition-transform duration-300"
        :class="detail.open ? 'translate-x-0' : 'translate-x-full'"
        aria-label="Booking details"
      >
        <template v-if="detail.appt">
          <!-- Header -->
          <header class="flex items-start justify-between gap-3 border-b border-black/5 px-5 py-4">
            <div>
              <div class="flex items-center gap-2.5">
                <h2 class="font-nixie text-[20px] font-semibold text-charcoal">{{ detail.appt.reference }}</h2>
                <span class="rounded-full border px-2.5 py-0.5 font-raleway text-[10.5px] font-bold uppercase tracking-[0.06em]" :class="statusCls(detail.appt.status)">{{ statusLabel(detail.appt.status) }}</span>
              </div>
              <p class="mt-0.5 font-raleway text-[13px] text-ink/60">Requested {{ createdLabel }}</p>
            </div>
            <button type="button" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink/60 hover:bg-black/5" aria-label="Close details" @click="detail.open = false">
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg>
            </button>
          </header>

          <!-- Body -->
          <div class="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <!-- Customer -->
            <section>
              <h3 class="ev-h">Customer</h3>
              <div class="mt-2 rounded-[8px] bg-cream/70 p-4">
                <p class="font-raleway text-[15px] font-semibold text-charcoal">{{ detail.appt.customerName }}</p>
                <p class="mt-1 font-raleway text-[14px] text-ink">{{ prettyPhone(detail.appt.customerPhone) }}</p>
                <p v-if="detail.appt.customerEmail" class="font-raleway text-[14px] text-ink">{{ detail.appt.customerEmail }}</p>
                <p v-if="detail.appt.customerNotes" class="mt-2 border-t border-black/5 pt-2 font-raleway text-[13.5px] italic text-ink/80">“{{ detail.appt.customerNotes }}”</p>
              </div>
            </section>

            <!-- Appointment -->
            <section>
              <h3 class="ev-h">Appointment</h3>
              <dl class="mt-2 grid grid-cols-2 gap-x-4 gap-y-3">
                <div>
                  <dt class="font-raleway text-[11px] font-bold uppercase tracking-[0.08em] text-ink/50">Date</dt>
                  <dd class="mt-0.5 font-raleway text-[14.5px] font-medium text-charcoal">{{ detail.appt.dateLabel }}</dd>
                </div>
                <div>
                  <dt class="font-raleway text-[11px] font-bold uppercase tracking-[0.08em] text-ink/50">Time</dt>
                  <dd class="mt-0.5 font-raleway text-[14.5px] font-medium text-charcoal">{{ detail.appt.timeLabel }}</dd>
                </div>
                <div>
                  <dt class="font-raleway text-[11px] font-bold uppercase tracking-[0.08em] text-ink/50">Stylist</dt>
                  <dd class="mt-0.5 font-raleway text-[14.5px] font-medium text-charcoal">{{ detail.appt.staff?.name || 'No preference' }}</dd>
                </div>
                <div>
                  <dt class="font-raleway text-[11px] font-bold uppercase tracking-[0.08em] text-ink/50">Total</dt>
                  <dd class="mt-0.5 font-raleway text-[14.5px] font-semibold text-charcoal">{{ detail.appt.totalLabel }}</dd>
                </div>
              </dl>
              <ul class="mt-3 divide-y divide-black/5 rounded-[8px] border border-black/10">
                <li v-for="(s, i) in detail.appt.services" :key="i" class="flex items-center justify-between px-3.5 py-2.5 font-raleway text-[14px]">
                  <span class="text-charcoal">{{ s.name }} <span class="text-ink/55">· {{ s.durationMinutes }} min</span></span>
                  <span class="font-semibold text-charcoal">{{ money(s.price) }}</span>
                </li>
              </ul>
            </section>

            <!-- Actions -->
            <section v-if="actions.length">
              <h3 class="ev-h">Actions</h3>
              <div class="mt-2 flex flex-wrap gap-2">
                <button
                  v-for="act in actions" :key="act.status" type="button"
                  class="rounded-[6px] px-3.5 py-2.5 font-raleway text-[13px] font-bold uppercase tracking-[0.05em] transition-colors disabled:opacity-50"
                  :class="act.cls" :disabled="working" @click="promptAction(act)"
                >{{ act.label }}</button>
                <button type="button" class="rounded-[6px] border border-black/15 px-3.5 py-2.5 font-raleway text-[13px] font-semibold text-charcoal transition-colors hover:border-taupe hover:bg-peach/30 disabled:opacity-50" :disabled="working" @click="openReschedule">Reschedule</button>
                <button type="button" class="rounded-[6px] border border-black/15 px-3.5 py-2.5 font-raleway text-[13px] font-semibold text-charcoal transition-colors hover:border-taupe hover:bg-peach/30 disabled:opacity-50" :disabled="working" @click="resendNotify">Resend WhatsApp</button>
              </div>
            </section>

            <!-- Reschedule panel -->
            <section v-if="reschedule.open" class="rounded-[8px] border border-taupe/40 bg-peach/15 p-4">
              <h3 class="ev-h !text-charcoal">Reschedule appointment</h3>
              <div class="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <label for="rs-date" class="input-label !text-[11px]">New date</label>
                  <input id="rs-date" v-model="reschedule.date" type="date" class="input-field !py-2.5 !text-[14px]" :min="todayIso" @change="loadRescheduleSlots" />
                </div>
                <div>
                  <label for="rs-time" class="input-label !text-[11px]">New time</label>
                  <select id="rs-time" v-model="reschedule.startMinute" class="input-field !py-2.5 !text-[14px]" :disabled="reschedule.loadingSlots || !reschedule.slots.length">
                    <option :value="null" disabled>{{ reschedule.loadingSlots ? 'Checking…' : reschedule.slots.length ? 'Choose a time' : 'No slots' }}</option>
                    <option v-for="s in reschedule.slots" :key="s.time" :value="s.time">{{ s.label }}</option>
                  </select>
                </div>
              </div>
              <div class="mt-3">
                <label for="rs-note" class="input-label !text-[11px]">Reason / note (optional)</label>
                <input id="rs-note" v-model.trim="reschedule.note" type="text" class="input-field !py-2.5 !text-[14px]" placeholder="e.g. Client requested a later slot" />
              </div>
              <div class="mt-3 flex gap-2">
                <button type="button" class="btn-primary !px-4 !py-2.5 !text-[12px]" :disabled="working || reschedule.startMinute == null || !reschedule.date" @click="applyReschedule">Confirm reschedule</button>
                <button type="button" class="btn-outline !px-4 !py-2.5 !text-[12px]" :disabled="working" @click="reschedule.open = false">Cancel</button>
              </div>
            </section>

            <!-- Internal notes -->
            <section>
              <h3 class="ev-h">Internal notes <span class="font-raleway text-[11px] font-normal normal-case tracking-normal text-ink/50">(never shown to the customer)</span></h3>
              <textarea v-model="detail.notesDraft" rows="3" maxlength="1000" class="input-field mt-2 resize-y !text-[14px]" placeholder="e.g. Prefers ammonia-free colour, allergic to a specific brand…"></textarea>
              <div class="mt-2 flex items-center justify-between">
                <p class="font-raleway text-[12px] text-ink/50">{{ detail.notesDraft.length }} / 1000</p>
                <button type="button" class="rounded-[6px] border border-black/15 px-3.5 py-2 font-raleway text-[12.5px] font-semibold text-charcoal transition-colors hover:border-taupe hover:bg-peach/30 disabled:opacity-50" :disabled="working || detail.notesDraft === (detail.appt.internalNotes || '')" @click="saveNotes">Save notes</button>
              </div>
            </section>

            <!-- WhatsApp notifications for this booking -->
            <section v-if="detail.appt.notifications?.length">
              <h3 class="ev-h">WhatsApp notifications</h3>
              <ul class="mt-2 space-y-2">
                <li v-for="n in detail.appt.notifications" :key="n.id" class="flex items-center justify-between gap-3 rounded-[8px] border border-black/10 px-3.5 py-2.5">
                  <div class="min-w-0">
                    <p class="font-raleway text-[13px] font-semibold text-charcoal">{{ notifLabel(n.type) }}</p>
                    <p class="truncate font-raleway text-[12px] text-ink/60">{{ n.lastError || (n.sentAt ? `Sent ${fmtDateTime(n.sentAt)}` : 'Queued') }}</p>
                  </div>
                  <span class="shrink-0 rounded-full px-2 py-0.5 font-raleway text-[10.5px] font-bold uppercase" :class="notifCls(n.status)">{{ n.status }}</span>
                </li>
              </ul>
            </section>

            <!-- Status history -->
            <section v-if="detail.appt.statusHistory?.length">
              <h3 class="ev-h">History</h3>
              <ol class="mt-2 space-y-2.5 border-l-2 border-black/10 pl-4">
                <li v-for="h in historyOrdered" :key="h.id" class="relative">
                  <span class="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-taupe"></span>
                  <p class="font-raleway text-[13.5px] text-charcoal">
                    <span class="font-semibold">{{ statusLabel(h.to) }}</span>
                    <span v-if="h.from" class="text-ink/55"> from {{ statusLabel(h.from) }}</span>
                    <span class="text-ink/55"> · {{ h.by }}</span>
                  </p>
                  <p class="font-raleway text-[12px] text-ink/55">{{ fmtDateTime(h.at) }}<template v-if="h.note"> — {{ h.note }}</template></p>
                </li>
              </ol>
            </section>
          </div>
        </template>

        <!-- Drawer loading -->
        <div v-else class="space-y-4 p-5" aria-hidden="true">
          <div class="h-7 w-40 animate-pulse rounded bg-black/10"></div>
          <div class="h-24 animate-pulse rounded-[8px] bg-black/5"></div>
          <div class="h-40 animate-pulse rounded-[8px] bg-black/5"></div>
        </div>
      </aside>
    </teleport>

    <!-- Confirm action modal -->
    <BaseModal :open="confirmModal.open" :title="confirmModal.title" @close="confirmModal.open = false">
      <p class="font-raleway text-[14.5px] leading-relaxed text-ink">{{ confirmModal.message }}</p>
      <div class="mt-4">
        <label for="cf-note" class="input-label">Note <span class="font-normal normal-case text-ink/50">(optional)</span></label>
        <input id="cf-note" v-model.trim="confirmModal.note" type="text" class="input-field" placeholder="e.g. Confirmed on call" />
      </div>
      <template #footer>
        <button type="button" class="btn-outline !px-4 !py-2.5 !text-[12px]" :disabled="working" @click="confirmModal.open = false">Cancel</button>
        <button type="button" class="btn-primary !px-4 !py-2.5 !text-[12px]" :class="confirmModal.danger ? '!bg-[#96463c] hover:!bg-[#7d372e]' : ''" :disabled="working" @click="runConfirmedAction">{{ working ? 'Working…' : confirmModal.confirmLabel }}</button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup>
import { reactive, ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import adminService from '@/services/admin.service.js';
import { apiErrorMessage } from '@/services/api.js';
import { availabilityService } from '@/services/catalog.service.js';
import { useToast } from '@/composables/useToast.js';
import { useAdminBadges } from '@/composables/useAdminBadges.js';
import { STATUS_META, prettyPhone, formatMoney } from '@/utils/format.js';
import BaseModal from '@/components/ui/BaseModal.vue';

const route = useRoute();
const toast = useToast();
const badges = useAdminBadges();

const filters = reactive({ q: '', status: 'ALL', from: '', to: '' });
const items = ref([]);
const total = ref(0);
const page = ref(1);
const pages = ref(1);
const loading = ref(true);
const working = ref(false);
const todayIso = new Date().toISOString().slice(0, 10);

const detail = reactive({ open: false, appt: null, notesDraft: '' });
const confirmModal = reactive({ open: false, title: '', message: '', confirmLabel: 'Confirm', danger: false, note: '', action: null });
const reschedule = reactive({ open: false, date: '', startMinute: null, note: '', slots: [], loadingSlots: false });

const statusLabel = (s) => STATUS_META[s]?.label || s;
const statusCls = (s) => STATUS_META[s]?.cls || 'bg-cream text-ink border-black/10';
const money = (n) => formatMoney(n, '₹');
const notifLabel = (t) => ({ NEW_BOOKING: 'New booking', BOOKING_CONFIRMED: 'Booking confirmed', BOOKING_CANCELLED: 'Booking cancelled', BOOKING_REJECTED: 'Booking rejected', BOOKING_COMPLETED: 'Booking completed', BOOKING_NO_SHOW: 'No-show', BOOKING_RESCHEDULED: 'Booking rescheduled' }[t] || t);
const notifCls = (s) => ({ SENT: 'bg-[#E9F2E7] text-[#3d6b3a]', PENDING: 'bg-[#FFF3DC] text-[#8a5b12]', FAILED: 'bg-[#F7E8E6] text-[#96463c]', SKIPPED: 'bg-[#EFEFEF] text-[#555]' }[s] || 'bg-cream text-ink');

const createdLabel = computed(() => fmtDateTime(detail.appt?.createdAt));
const historyOrdered = computed(() => [...(detail.appt?.statusHistory || [])].sort((a, b) => new Date(b.at) - new Date(a.at)));

/** Which status buttons to offer for the current state */
const actions = computed(() => {
  const s = detail.appt?.status;
  if (!s) return [];
  const A = [];
  const add = (status, label, cls, danger = false, msg) => A.push({ status, label, cls, danger, msg });
  if (s === 'PENDING') {
    add('CONFIRMED', 'Confirm', 'bg-[#4d7a4a] text-white hover:bg-[#3d6639]', false, 'Confirm this appointment? The customer will be notified on WhatsApp.');
    add('REJECTED', 'Reject', 'border border-[#96463c] text-[#96463c] hover:bg-[#F7E8E6]', true, 'Reject this booking request? The slot will be released.');
  }
  if (s === 'CONFIRMED') {
    add('COMPLETED', 'Mark completed', 'bg-[#39547a] text-white hover:bg-[#2c4364]', false, 'Mark this appointment as completed?');
    add('NO_SHOW', 'No show', 'border border-black/20 text-charcoal hover:bg-cream', true, 'Mark this appointment as a no-show?');
    add('CANCELLED', 'Cancel', 'border border-[#96463c] text-[#96463c] hover:bg-[#F7E8E6]', true, 'Cancel this appointment? The slot will be released and the customer notified.');
  }
  if (['CANCELLED', 'REJECTED'].includes(s)) {
    add('CONFIRMED', 'Reinstate & confirm', 'bg-[#4d7a4a] text-white hover:bg-[#3d6639]', false, 'Reinstate this booking as confirmed? Availability is re-checked automatically.');
  }
  return A;
});

function fmtDateTime(v) {
  if (!v) return '';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(v));
}

/* ── data ── */
async function load() {
  loading.value = true;
  try {
    const res = await adminService.listBookings({ status: filters.status, q: filters.q || undefined, from: filters.from || undefined, to: filters.to || undefined, page: page.value, limit: 20 });
    items.value = res.items;
    total.value = res.total;
    pages.value = res.pages;
  } catch (e) {
    toast.error(apiErrorMessage(e));
  } finally {
    loading.value = false;
  }
}
function applyFilters() { page.value = 1; load(); }
function resetFilters() { filters.q = ''; filters.status = 'ALL'; filters.from = ''; filters.to = ''; page.value = 1; load(); }
function goPage(p) { page.value = p; load(); }

/* ── detail drawer ── */
async function openDetail(a) {
  detail.open = true;
  detail.appt = a;
  detail.notesDraft = a.internalNotes || '';
  reschedule.open = false;
  try {
    const fresh = await adminService.getBooking(a.id);
    detail.appt = fresh;
    detail.notesDraft = fresh.internalNotes || '';
  } catch (e) { toast.error(apiErrorMessage(e)); }
}
async function refreshDetail() {
  if (!detail.appt) return;
  try {
    detail.appt = await adminService.getBooking(detail.appt.id);
    detail.notesDraft = detail.appt.internalNotes || '';
  } catch { /* keep old */ }
}

function promptAction(act) {
  confirmModal.title = `${act.label} — ${detail.appt.reference}`;
  confirmModal.message = act.msg || `Change status to ${statusLabel(act.status)}?`;
  confirmModal.confirmLabel = act.label;
  confirmModal.danger = act.danger;
  confirmModal.note = '';
  confirmModal.action = () => adminService.setBookingStatus(detail.appt.id, act.status, confirmModal.note);
  confirmModal.open = true;
}
async function runConfirmedAction() {
  if (!confirmModal.action) return;
  working.value = true;
  try {
    const updated = await confirmModal.action();
    detail.appt = updated;
    detail.notesDraft = updated.internalNotes || '';
    confirmModal.open = false;
    reschedule.open = false;
    toast.success(`Booking ${updated.reference} is now ${statusLabel(updated.status).toLowerCase()}.`);
    await load();
  } catch (e) {
    toast.error(apiErrorMessage(e));
  } finally {
    working.value = false;
  }
}

/* ── reschedule ── */
function openReschedule() {
  reschedule.open = true;
  reschedule.date = '';
  reschedule.startMinute = null;
  reschedule.note = '';
  reschedule.slots = [];
}
async function loadRescheduleSlots() {
  if (!reschedule.date || !detail.appt) return;
  reschedule.loadingSlots = true;
  reschedule.startMinute = null;
  try {
    const res = await availabilityService.getDay({
      date: reschedule.date,
      duration: detail.appt.durationMinutes,
      staffId: detail.appt.staff?.id || 'any',
    });
    reschedule.slots = res.slots || [];
    if (!reschedule.slots.length) toast.info('No open slots on that date for this stylist and duration.');
  } catch (e) {
    toast.error(apiErrorMessage(e));
    reschedule.slots = [];
  } finally {
    reschedule.loadingSlots = false;
  }
}
async function applyReschedule() {
  working.value = true;
  try {
    const updated = await adminService.rescheduleBooking(detail.appt.id, {
      date: reschedule.date,
      startMinute: reschedule.startMinute,
      staffId: detail.appt.staff?.id || undefined,
      note: reschedule.note || undefined,
    });
    detail.appt = updated;
    reschedule.open = false;
    toast.success('Appointment rescheduled — the customer has been notified on WhatsApp.');
    await load();
  } catch (e) {
    toast.error(apiErrorMessage(e));
  } finally {
    working.value = false;
  }
}

async function saveNotes() {
  working.value = true;
  try {
    const updated = await adminService.setInternalNotes(detail.appt.id, detail.notesDraft);
    detail.appt = updated;
    toast.success('Internal notes saved.');
  } catch (e) {
    toast.error(apiErrorMessage(e));
  } finally {
    working.value = false;
  }
}

async function resendNotify() {
  working.value = true;
  try {
    const res = await adminService.resendNotification(detail.appt.id);
    toast.success(`WhatsApp notification queued (${String(res.status).toLowerCase()}).`);
    await refreshDetail();
  } catch (e) {
    toast.error(apiErrorMessage(e));
  } finally {
    working.value = false;
  }
}

/* ── init from query (?status=PENDING&open=id) ── */
onMounted(async () => {
  if (typeof route.query.status === 'string') filters.status = route.query.status;
  await load();
  if (typeof route.query.open === 'string') {
    const found = items.value.find((x) => x.id === route.query.open);
    if (found) openDetail(found);
    else {
      try { detail.appt = await adminService.getBooking(route.query.open); detail.open = true; detail.notesDraft = detail.appt.internalNotes || ''; } catch { /* ignore */ }
    }
  }
});
watch(() => detail.open, (v) => { if (!v) { reschedule.open = false; } });
</script>

<style scoped>
.ev-h { @apply font-raleway text-[11.5px] font-bold uppercase tracking-[0.1em] text-ink/55; }
</style>

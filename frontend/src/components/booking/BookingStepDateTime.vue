<template>
  <!-- STEP 3 — Interactive calendar + available time slots -->
  <div>
    <h2 class="font-nixie text-[22px] font-semibold text-ink md:text-[26px]">Pick a date &amp; time</h2>
    <p class="mt-1.5 font-raleway text-[14.5px] text-ink/80">
      Availability is live — slots update as soon as a time is taken.
      <template v-if="durationLabel">Appointments need about {{ durationLabel }}.</template>
    </p>

    <div class="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
      <!-- ── Calendar ── -->
      <div class="rounded-[10px] border border-black/10 p-4 md:p-5">
        <div class="flex items-center justify-between">
          <button type="button" class="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-ink transition-colors hover:border-taupe hover:bg-peach/30 disabled:opacity-30" :disabled="!canPrevMonth" aria-label="Previous month" @click="changeMonth(-1)">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 19l-7-7 7-7"/></svg>
          </button>
          <h3 class="font-nixie text-[18px] font-semibold text-ink md:text-[19px]" aria-live="polite">{{ monthLabel }}</h3>
          <button type="button" class="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-ink transition-colors hover:border-taupe hover:bg-peach/30 disabled:opacity-30" :disabled="!canNextMonth" aria-label="Next month" @click="changeMonth(1)">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 5l7 7-7 7"/></svg>
          </button>
        </div>

        <!-- weekday header -->
        <div class="mt-4 grid grid-cols-7 text-center font-raleway text-[11.5px] font-bold uppercase tracking-[0.06em] text-ink/50">
          <span v-for="d in weekdays" :key="d" class="py-1">{{ d }}</span>
        </div>

        <!-- days -->
        <div class="mt-1 grid grid-cols-7 gap-1" role="grid" aria-label="Choose a date">
          <!-- leading blanks -->
          <span v-for="b in leadingBlanks" :key="'b' + b" aria-hidden="true"></span>
          <button
            v-for="d in days"
            :key="d.date"
            type="button"
            class="relative flex h-11 items-center justify-center rounded-full font-raleway text-[14.5px] transition-colors md:h-12"
            :class="dayClass(d)"
            :disabled="!d.available"
            :aria-label="`${niceDate(d.date)}${d.available ? ` — ${d.slotCount} slots` : ' — unavailable'}`"
            :aria-pressed="booking.date === d.date"
            @click="selectDate(d.date)"
          >
            {{ d.dayNum }}
            <span v-if="d.available && booking.date !== d.date" class="absolute bottom-1.5 h-[4px] w-[4px] rounded-full bg-taupe" aria-hidden="true"></span>
          </button>
        </div>

        <!-- month loading -->
        <div v-if="monthLoading" class="mt-3 flex items-center justify-center gap-2 font-raleway text-[13px] text-ink/60">
          <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-taupe/30 border-t-taupe"></span> Checking availability…
        </div>
        <p v-else-if="monthError" class="mt-3 text-center font-raleway text-[13px] text-[#96463c]">{{ monthError }}</p>

        <div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-black/5 pt-3 font-raleway text-[12px] text-ink/60">
          <span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-taupe"></span>Available</span>
          <span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full border border-black/15 bg-white"></span>Unavailable</span>
          <span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-charcoal"></span>Selected</span>
        </div>
      </div>

      <!-- ── Time slots ── -->
      <div class="rounded-[10px] border border-black/10 p-4 md:p-5">
        <h3 class="font-nixie text-[18px] font-semibold text-ink md:text-[19px]">
          <template v-if="booking.date">{{ niceDate(booking.date) }}</template>
          <template v-else>Available times</template>
        </h3>

        <!-- no date chosen yet -->
        <p v-if="!booking.date" class="mt-3 font-raleway text-[14px] text-ink/70">
          Select a date on the calendar to see open time slots.
        </p>

        <!-- day loading skeleton -->
        <div v-else-if="dayLoading" class="mt-4 space-y-4" aria-hidden="true">
          <div v-for="g in 3" :key="g">
            <div class="h-3 w-20 animate-pulse rounded bg-black/10"></div>
            <div class="mt-2 grid grid-cols-3 gap-2">
              <div v-for="i in 6" :key="i" class="h-10 animate-pulse rounded-[6px] bg-black/5"></div>
            </div>
          </div>
        </div>

        <p v-else-if="dayError" class="mt-3 rounded-[6px] border border-[#e5c5c1] bg-[#F7E8E6] px-3 py-2 font-raleway text-[13.5px] text-[#96463c]">{{ dayError }}</p>

        <!-- no slots -->
        <div v-else-if="slotGroups.length === 0" class="mt-3 rounded-[8px] bg-peach/30 px-4 py-3">
          <p class="font-raleway text-[14px] font-semibold text-charcoal">No times left on this date</p>
          <p class="mt-1 font-raleway text-[13.5px] text-ink/75">Please try another day{{ booking.staffId !== 'any' ? ', or choose “No Preference” to see more availability' : '' }}.</p>
        </div>

        <!-- grouped slots -->
        <div v-else class="mt-4 space-y-5">
          <div v-for="g in slotGroups" :key="g.label">
            <p class="font-raleway text-[12px] font-bold uppercase tracking-[0.1em] text-ink/50">{{ g.label }}</p>
            <div class="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-3">
              <button
                v-for="s in g.slots"
                :key="s.time"
                type="button"
                class="h-10 rounded-[6px] border font-raleway text-[13.5px] font-semibold transition-all"
                :class="booking.startMinute === s.time
                  ? 'border-charcoal bg-charcoal text-white'
                  : 'border-black/10 bg-white text-ink hover:border-taupe hover:bg-peach/25'"
                :aria-pressed="booking.startMinute === s.time"
                @click="booking.setTime(s.time)"
              >
                {{ s.label }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-8 flex items-center justify-between gap-3">
      <button type="button" class="btn-outline" @click="booking.step = 2">
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>
        Back
      </button>
      <button
        type="button"
        class="btn-primary"
        :disabled="booking.startMinute == null || !booking.date"
        :class="booking.startMinute == null ? 'cursor-not-allowed opacity-40 hover:!bg-ink hover:!text-white' : ''"
        @click="booking.step = 4"
      >
        Continue to Details
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { availabilityService } from '@/services/catalog.service.js';
import { apiErrorMessage } from '@/services/api.js';
import { useSiteStore } from '@/stores/site.store.js';
import { useBookingStore } from '@/stores/booking.store.js';
import { formatDuration, formatDateNice } from '@/utils/format.js';

const site = useSiteStore();
const booking = useBookingStore();

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const todayStr = computed(() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
});

const viewYear = ref(new Date().getFullYear());
const viewMonth = ref(new Date().getMonth()); // 0-based
const monthData = ref([]); // [{date, available, slotCount}]
const monthLoading = ref(false);
const monthError = ref('');

const days = ref([]); // computed grid
const slots = ref([]);
const dayLoading = ref(false);
const dayError = ref('');

/* ── derived values ── */
const duration = computed(() => booking.serviceIds.reduce((sum, id) => sum + (site.serviceById(id)?.durationMinutes || 0), 0));
const durationLabel = computed(() => (duration.value ? formatDuration(duration.value) : ''));

const monthKey = computed(() => `${viewYear.value}-${String(viewMonth.value + 1).padStart(2, '0')}`);
const monthLabel = computed(() =>
  new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(viewYear.value, viewMonth.value, 1)),
);
const currentMonthKey = computed(() => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`;
});
const maxMonthKey = computed(() => {
  const d = new Date();
  d.setDate(d.getDate() + (site.settings?.maxAdvanceDays || 45));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
});
const canPrevMonth = computed(() => monthKey.value > currentMonthKey.value);
const canNextMonth = computed(() => monthKey.value < maxMonthKey.value);

const niceDate = (iso) => formatDateNice(iso);

/* ── grid building (weeks start on Monday) ── */
function buildDays() {
  const year = viewYear.value;
  const month = viewMonth.value;
  const first = new Date(year, month, 1);
  // Monday-first offset: getDay() → 0=Sun..6=Sat; map Sun→6
  const offset = (first.getDay() + 6) % 7;
  const total = new Date(year, month + 1, 0).getDate();
  const avail = new Map(monthData.value.map((d) => [d.date, d]));
  const out = [];
  for (let n = 1; n <= total; n++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
    const info = avail.get(iso);
    out.push({ date: iso, dayNum: n, available: !!info?.available, slotCount: info?.slotCount || 0 });
  }
  days.value = out;
}
const leadingBlanks = computed(() => {
  const first = new Date(viewYear.value, viewMonth.value, 1);
  return (first.getDay() + 6) % 7;
});

function dayClass(d) {
  if (booking.date === d.date) return 'bg-charcoal font-bold text-white shadow-[0_2px_10px_rgba(63,68,75,0.35)]';
  if (!d.available) return 'cursor-not-allowed text-ink/25';
  const isToday = d.date === todayStr.value;
  return `bg-peach/25 text-charcoal hover:bg-peach/60 ${isToday ? 'ring-1 ring-taupe/50 font-bold' : ''}`;
}

/* ── data loading ── */
async function loadMonth() {
  if (!duration.value) { monthData.value = []; buildDays(); return; }
  monthLoading.value = true;
  monthError.value = '';
  try {
    monthData.value = await availabilityService.getMonth({
      month: monthKey.value,
      duration: duration.value,
      staffId: booking.staffId,
      serviceIds: booking.serviceIds,
    });
  } catch (e) {
    monthError.value = apiErrorMessage(e);
    monthData.value = [];
  } finally {
    monthLoading.value = false;
    buildDays();
  }
}

async function loadDay() {
  if (!booking.date || !duration.value) { slots.value = []; return; }
  dayLoading.value = true;
  dayError.value = '';
  try {
    const res = await availabilityService.getDay({
      date: booking.date,
      duration: duration.value,
      staffId: booking.staffId,
      serviceIds: booking.serviceIds,
    });
    slots.value = res.slots || [];
    // If the previously chosen time vanished (e.g. taken while user was deciding), clear it
    if (booking.startMinute != null && !slots.value.some((s) => s.time === booking.startMinute)) {
      booking.startMinute = null;
    }
  } catch (e) {
    slots.value = [];
    dayError.value = apiErrorMessage(e);
  } finally {
    dayLoading.value = false;
  }
}

const slotGroups = computed(() => {
  const morning = slots.value.filter((s) => s.time < 720);
  const afternoon = slots.value.filter((s) => s.time >= 720 && s.time < 1020);
  const evening = slots.value.filter((s) => s.time >= 1020);
  return [
    { label: 'Morning', slots: morning },
    { label: 'Afternoon', slots: afternoon },
    { label: 'Evening', slots: evening },
  ].filter((g) => g.slots.length);
});

function changeMonth(dir) {
  const d = new Date(viewYear.value, viewMonth.value + dir, 1);
  viewYear.value = d.getFullYear();
  viewMonth.value = d.getMonth();
}

function selectDate(iso) {
  booking.setDate(iso);
}

/* ── lifecycle & reactivity ── */
onMounted(async () => {
  await site.load();
  buildDays();
  await loadMonth();
  if (booking.date) await loadDay();
});

// re-check availability whenever the staff/service selection changes
watch(() => [booking.staffId, booking.serviceIds.join(',')], async () => {
  await loadMonth();
  if (booking.date) await loadDay();
});
watch(() => booking.date, async () => {
  if (booking.date) await loadDay();
});
watch([viewYear, viewMonth], buildDays);
</script>

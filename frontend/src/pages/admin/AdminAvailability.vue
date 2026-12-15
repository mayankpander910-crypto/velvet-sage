<template>
  <div class="space-y-5">
    <div class="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <!-- ═══ Salon opening hours ═══ -->
      <section class="rounded-[10px] border border-black/5 bg-white">
        <header class="border-b border-black/5 px-5 py-3.5">
          <h2 class="font-nixie text-[17px] font-semibold text-charcoal">Salon Opening Hours</h2>
          <p class="mt-0.5 font-raleway text-[12.5px] text-ink/60">The weekly window within which any appointment can be booked.</p>
        </header>
        <div v-if="loading" class="space-y-2 p-5" aria-hidden="true"><div v-for="i in 7" :key="i" class="h-11 animate-pulse rounded bg-black/5"></div></div>
        <div v-else class="space-y-2 p-5">
          <div v-for="h in salonHours" :key="h.dayOfWeek" class="flex flex-wrap items-center gap-3 rounded-[8px] border border-black/10 px-3.5 py-2.5">
            <label class="flex w-[110px] cursor-pointer items-center gap-2 font-raleway text-[13.5px] font-semibold text-charcoal">
              <input v-model="h.isClosed" type="checkbox" class="h-4 w-4 accent-[#A0886D]" /> {{ DAY_NAMES[h.dayOfWeek] }}
            </label>
            <template v-if="!h.isClosed">
              <input v-model="h.open" type="time" class="input-field w-[118px] !py-1.5 !text-[13px]" aria-label="Opens at" />
              <span class="text-ink/40">→</span>
              <input v-model="h.close" type="time" class="input-field w-[118px] !py-1.5 !text-[13px]" aria-label="Closes at" />
            </template>
            <span v-else class="font-raleway text-[13px] text-ink/45">Closed all day</span>
          </div>
          <p v-if="hoursError" class="font-raleway text-[13px] text-[#96463c]">{{ hoursError }}</p>
          <div class="flex justify-end pt-1">
            <button type="button" class="btn-primary !px-5 !py-2.5 !text-[12px]" :disabled="savingHours" @click="saveSalonHours">{{ savingHours ? 'Saving…' : 'Save opening hours' }}</button>
          </div>
        </div>
      </section>

      <!-- ═══ Booking rules (interval, buffer, lead time, advance) ═══ -->
      <section class="rounded-[10px] border border-black/5 bg-white">
        <header class="border-b border-black/5 px-5 py-3.5">
          <h2 class="font-nixie text-[17px] font-semibold text-charcoal">Booking Rules</h2>
          <p class="mt-0.5 font-raleway text-[12.5px] text-ink/60">How slots are generated and how far ahead clients can book.</p>
        </header>
        <div v-if="loading" class="space-y-2 p-5" aria-hidden="true"><div v-for="i in 5" :key="i" class="h-11 animate-pulse rounded bg-black/5"></div></div>
        <div v-else class="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <div>
            <label class="input-label" for="av-int">Slot interval (min)</label>
            <select id="av-int" v-model.number="rules.bookingIntervalMinutes" class="input-field">
              <option v-for="v in [5, 10, 15, 20, 30, 45, 60]" :key="v" :value="v">{{ v }} minutes</option>
            </select>
          </div>
          <div>
            <label class="input-label" for="av-buf">Default buffer after (min)</label>
            <input id="av-buf" v-model.number="rules.defaultBufferMinutes" type="number" min="0" max="120" step="5" class="input-field" />
          </div>
          <div>
            <label class="input-label" for="av-lead">Minimum notice (min)</label>
            <input id="av-lead" v-model.number="rules.minLeadTimeMinutes" type="number" min="0" max="1440" step="15" class="input-field" />
            <p class="mt-1 font-raleway text-[11.5px] text-ink/50">Earliest a new booking can start from now.</p>
          </div>
          <div>
            <label class="input-label" for="av-adv">Book up to (days ahead)</label>
            <input id="av-adv" v-model.number="rules.maxAdvanceDays" type="number" min="1" max="365" class="input-field" />
          </div>
          <p class="font-raleway text-[12px] text-ink/55 sm:col-span-2">Per-service buffers can be overridden in Services. Staff-level hours and day-offs live under Team.</p>
          <p v-if="rulesError" class="font-raleway text-[13px] text-[#96463c] sm:col-span-2">{{ rulesError }}</p>
          <div class="flex justify-end sm:col-span-2">
            <button type="button" class="btn-primary !px-5 !py-2.5 !text-[12px]" :disabled="savingRules" @click="saveRules">{{ savingRules ? 'Saving…' : 'Save booking rules' }}</button>
          </div>
        </div>
      </section>
    </div>

    <!-- ═══ Blocked dates & slots ═══ -->
    <section class="rounded-[10px] border border-black/5 bg-white">
      <header class="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 px-5 py-3.5">
        <div>
          <h2 class="font-nixie text-[17px] font-semibold text-charcoal">Blocked Dates &amp; Slots</h2>
          <p class="mt-0.5 font-raleway text-[12.5px] text-ink/60">Holidays, team training, private events — whole days or partial windows are removed from online availability.</p>
        </div>
      </header>

      <div class="grid grid-cols-1 gap-5 p-5 lg:grid-cols-[380px_1fr]">
        <!-- Add form -->
        <form class="h-fit space-y-3.5 rounded-[8px] border border-black/10 bg-cream/50 p-4" novalidate @submit.prevent="addBlock">
          <div>
            <label class="input-label" for="bl-date">Date *</label>
            <input id="bl-date" v-model="block.date" type="date" class="input-field" :min="todayIso" />
          </div>
          <label class="inline-flex cursor-pointer items-center gap-2 font-raleway text-[14px] text-charcoal">
            <input v-model="block.allDay" type="checkbox" class="h-4 w-4 accent-[#A0886D]" /> Block the whole day
          </label>
          <div v-if="!block.allDay" class="grid grid-cols-2 gap-3">
            <div>
              <label class="input-label" for="bl-from">From</label>
              <input id="bl-from" v-model="block.from" type="time" class="input-field !py-2 !text-[13.5px]" />
            </div>
            <div>
              <label class="input-label" for="bl-to">To</label>
              <input id="bl-to" v-model="block.to" type="time" class="input-field !py-2 !text-[13.5px]" />
            </div>
          </div>
          <div>
            <label class="input-label" for="bl-reason">Reason <span class="font-normal normal-case text-ink/50">(optional)</span></label>
            <input id="bl-reason" v-model.trim="block.reason" type="text" maxlength="200" class="input-field" placeholder="e.g. Diwali holiday, team training" />
          </div>
          <p v-if="block.error" class="font-raleway text-[13px] text-[#96463c]">{{ block.error }}</p>
          <button type="submit" class="btn-primary w-full !py-2.5 !text-[12px]" :disabled="savingBlock">{{ savingBlock ? 'Adding…' : '+ Block this time' }}</button>
        </form>

        <!-- List -->
        <div>
          <div v-if="loading" class="space-y-2" aria-hidden="true"><div v-for="i in 3" :key="i" class="h-[52px] animate-pulse rounded bg-black/5"></div></div>
          <div v-else-if="blocked.length" class="divide-y divide-black/5 rounded-[8px] border border-black/10">
            <div v-for="b in blocked" :key="b.id" class="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3">
              <div class="w-[150px] shrink-0">
                <p class="font-raleway text-[14px] font-semibold text-charcoal">{{ niceDate(b.date) }}</p>
              </div>
              <p class="flex-1 font-raleway text-[13.5px] text-ink">
                <span v-if="b.allDay" class="rounded-full bg-[#F7E8E6] px-2.5 py-0.5 text-[12px] font-semibold text-[#96463c]">All day</span>
                <span v-else>{{ minutesTo12h(b.startMinute) }} – {{ minutesTo12h(b.endMinute) }}</span>
                <span v-if="b.reason" class="text-ink/60"> · {{ b.reason }}</span>
              </p>
              <button type="button" class="adm-mini !text-[#96463c]" @click="removeBlock(b)">Remove</button>
            </div>
          </div>
          <div v-else class="rounded-[8px] border border-dashed border-black/15 px-5 py-10 text-center">
            <p class="font-nixie text-[16px] text-charcoal">Nothing blocked</p>
            <p class="mt-1 font-raleway text-[13px] text-ink/55">Blocked days and windows will appear here.</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue';
import adminService from '@/services/admin.service.js';
import { apiErrorMessage, apiFieldErrors } from '@/services/api.js';
import { useToast } from '@/composables/useToast.js';
import { DAY_NAMES, hhmmToMinutes, minutesToHHMM, minutesTo12h } from '@/utils/format.js';

const toast = useToast();
const loading = ref(true);
const salonHours = ref([]);
const blocked = ref([]);
const rules = reactive({ bookingIntervalMinutes: 15, defaultBufferMinutes: 10, minLeadTimeMinutes: 120, maxAdvanceDays: 45 });
const block = reactive({ date: '', allDay: true, from: '10:00', to: '14:00', reason: '', error: '' });
const hoursError = ref('');
const rulesError = ref('');
const savingHours = ref(false);
const savingRules = ref(false);
const savingBlock = ref(false);
const todayIso = new Date().toISOString().slice(0, 10);

function niceDate(iso) { return new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`)); }

async function load() {
  loading.value = true;
  try {
    const [hours, blocks, settingsRes] = await Promise.all([
      adminService.getSalonHours(),
      adminService.listBlockedTimes(),
      adminService.getSettings(),
    ]);
    salonHours.value = hours.map((h) => ({ dayOfWeek: h.dayOfWeek, isClosed: h.isClosed, open: minutesToHHMM(h.openMinute), close: minutesToHHMM(h.closeMinute) }));
    blocked.value = blocks;
    const s = settingsRes.settings;
    rules.bookingIntervalMinutes = s.bookingIntervalMinutes;
    rules.defaultBufferMinutes = s.defaultBufferMinutes;
    rules.minLeadTimeMinutes = s.minLeadTimeMinutes;
    rules.maxAdvanceDays = s.maxAdvanceDays;
  } catch (e) { toast.error(apiErrorMessage(e)); }
  finally { loading.value = false; }
}

async function saveSalonHours() {
  hoursError.value = '';
  for (const h of salonHours.value) {
    if (h.isClosed) continue;
    const o = hhmmToMinutes(h.open), c = hhmmToMinutes(h.close);
    if (o == null || c == null || c <= o) { hoursError.value = `${DAY_NAMES[h.dayOfWeek]}: closing time must be after opening time.`; return; }
  }
  savingHours.value = true;
  try {
    await adminService.setSalonHours(salonHours.value.map((h) => ({
      dayOfWeek: h.dayOfWeek, isClosed: h.isClosed,
      openMinute: hhmmToMinutes(h.open) ?? 600, closeMinute: hhmmToMinutes(h.close) ?? 1140,
    })));
    toast.success('Salon hours saved. Availability recalculated instantly.');
  } catch (e) { hoursError.value = apiErrorMessage(e); }
  finally { savingHours.value = false; }
}

async function saveRules() {
  rulesError.value = '';
  if (rules.maxAdvanceDays < 1) { rulesError.value = 'Book-ahead window must be at least 1 day.'; return; }
  savingRules.value = true;
  try {
    await adminService.saveSettings({
      bookingIntervalMinutes: Number(rules.bookingIntervalMinutes),
      defaultBufferMinutes: Number(rules.defaultBufferMinutes),
      minLeadTimeMinutes: Number(rules.minLeadTimeMinutes),
      maxAdvanceDays: Number(rules.maxAdvanceDays),
    });
    toast.success('Booking rules updated.');
  } catch (e) { rulesError.value = apiErrorMessage(e); }
  finally { savingRules.value = false; }
}

async function addBlock() {
  block.error = '';
  if (!block.date) { block.error = 'Choose a date to block.'; return; }
  let payload;
  if (block.allDay) payload = { date: block.date, allDay: true, reason: block.reason || undefined };
  else {
    const s = hhmmToMinutes(block.from), e = hhmmToMinutes(block.to);
    if (s == null || e == null || e <= s) { block.error = '“To” must be after “From”.'; return; }
    payload = { date: block.date, allDay: false, startMinute: Number(s), endMinute: Number(e), reason: block.reason || undefined };
  }
  savingBlock.value = true;
  try {
    await adminService.createBlockedTime(payload);
    toast.success('Time blocked — it is no longer bookable online.');
    block.date = ''; block.reason = '';
    blocked.value = await adminService.listBlockedTimes();
  } catch (e) {
    const fe = apiFieldErrors(e);
    block.error = Object.values(fe)[0] || apiErrorMessage(e);
  } finally { savingBlock.value = false; }
}

async function removeBlock(b) {
  try {
    await adminService.deleteBlockedTime(b.id);
    blocked.value = blocked.value.filter((x) => x.id !== b.id);
    toast.success('Block removed — the time is bookable again.');
  } catch (e) { toast.error(apiErrorMessage(e)); }
}

onMounted(load);
</script>

<style scoped>
.adm-mini { @apply rounded-[6px] border border-black/10 px-2.5 py-1.5 font-raleway text-[12px] font-semibold text-charcoal transition-colors hover:border-taupe hover:bg-peach/30; }
</style>

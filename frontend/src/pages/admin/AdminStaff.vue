<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="font-raleway text-[14px] text-ink/70">Team members, their specialties and the services they can perform. New staff start with Mon–Sat, 10:00–19:00 — adjust in the hours editor.</p>
      <button type="button" class="btn-primary !px-4 !py-2.5 !text-[12px]" @click="openModal()">+ New Team Member</button>
    </div>

    <div v-if="loading" class="grid grid-cols-1 gap-4 md:grid-cols-2" aria-hidden="true">
      <div v-for="i in 4" :key="i" class="h-[200px] animate-pulse rounded-[10px] bg-white"></div>
    </div>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <article v-for="m in staff" :key="m.id" class="rounded-[10px] border border-black/5 bg-white p-5" :class="m.isActive ? '' : 'opacity-60'">
        <div class="flex items-start gap-4">
          <img :src="assetUrl(m.photoUrl) || '/images/staff-anaya.jpg'" :alt="m.name" class="h-[76px] w-[76px] shrink-0 rounded-full object-cover object-top" />
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-nixie text-[18px] font-semibold text-charcoal">{{ m.name }}</h2>
              <span v-if="!m.isActive" class="rounded-full bg-[#EFEFEF] px-2 py-0.5 font-raleway text-[10.5px] font-bold uppercase text-ink/60">Inactive</span>
            </div>
            <p class="font-raleway text-[13.5px] text-ink/75">{{ m.title }}</p>
            <p class="mt-1.5 font-raleway text-[12.5px] text-ink/55">{{ m.serviceIds.length }} services · {{ m.appointmentCount }} appointments</p>
          </div>
        </div>

        <!-- working days strip -->
        <div class="mt-4 flex gap-1.5">
          <span v-for="d in 7" :key="d" class="flex h-7 flex-1 items-center justify-center rounded-[5px] font-raleway text-[10.5px] font-bold uppercase" :class="hasDay(m, (d % 7)) ? 'bg-sage/50 text-charcoal' : 'bg-cream text-ink/35'">
            {{ DAY_SHORT[d % 7] }}
          </span>
        </div>

        <div class="mt-4 flex flex-wrap gap-2">
          <button type="button" class="adm-mini" @click="openModal(m)">Edit profile</button>
          <button type="button" class="adm-mini" @click="openHours(m)">Hours &amp; time off</button>
          <button type="button" class="adm-mini" :class="m.isActive ? '!text-[#96463c]' : ''" @click="toggleActive(m)">{{ m.isActive ? 'Deactivate' : 'Activate' }}</button>
        </div>
      </article>
    </div>

    <!-- ═══ Staff profile modal ═══ -->
    <BaseModal :open="modal.open" :title="modal.id ? 'Edit team member' : 'New team member'" wide @close="modal.open = false">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label class="input-label" for="st-name">Full name *</label>
          <input id="st-name" v-model.trim="modal.form.name" type="text" class="input-field" />
        </div>
        <div>
          <label class="input-label" for="st-title">Title / role *</label>
          <input id="st-title" v-model.trim="modal.form.title" type="text" class="input-field" placeholder="e.g. Senior Stylist · Colour Specialist" />
        </div>
        <div class="sm:col-span-2">
          <label class="input-label" for="st-bio">Short bio</label>
          <textarea id="st-bio" v-model.trim="modal.form.bio" rows="3" maxlength="800" class="input-field resize-y" placeholder="Shown on the Meet The Team page."></textarea>
        </div>
        <div class="sm:col-span-2">
          <ImageUploadField v-model="modal.form.photoUrl" label="Portrait photo" />
        </div>
        <div>
          <label class="input-label" for="st-email">Email <span class="font-normal normal-case text-ink/50">(internal)</span></label>
          <input id="st-email" v-model.trim="modal.form.email" type="email" class="input-field" />
        </div>
        <div>
          <label class="input-label" for="st-phone">Phone <span class="font-normal normal-case text-ink/50">(internal)</span></label>
          <input id="st-phone" v-model.trim="modal.form.phone" type="tel" class="input-field" />
        </div>
        <div>
          <label class="input-label" for="st-sort">Sort order</label>
          <input id="st-sort" v-model.number="modal.form.sortOrder" type="number" min="0" class="input-field" />
        </div>
        <label class="inline-flex cursor-pointer items-center gap-2 self-end pb-3 font-raleway text-[14px] text-charcoal">
          <input v-model="modal.form.isActive" type="checkbox" class="h-4 w-4 accent-[#A0886D]" /> Active (bookable)
        </label>
        <div class="sm:col-span-2">
          <p class="input-label">Services this person can perform *</p>
          <div class="max-h-[220px] space-y-3 overflow-y-auto rounded-[8px] border border-black/10 p-3.5">
            <div v-for="cat in serviceTree" :key="cat.id">
              <p class="font-raleway text-[11px] font-bold uppercase tracking-[0.08em] text-ink/50">{{ cat.name }}</p>
              <div class="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                <label v-for="s in cat.services" :key="s.id" class="inline-flex cursor-pointer items-center gap-2 font-raleway text-[13.5px] text-charcoal">
                  <input type="checkbox" :value="s.id" v-model="modal.form.serviceIds" class="h-4 w-4 accent-[#A0886D]" /> {{ s.name }}
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p v-if="modal.error" class="mt-3 rounded-[6px] border border-[#e5c5c1] bg-[#F7E8E6] px-3 py-2 font-raleway text-[13px] text-[#96463c]">{{ modal.error }}</p>
      <template #footer>
        <button type="button" class="btn-outline !px-4 !py-2.5 !text-[12px]" :disabled="saving" @click="modal.open = false">Cancel</button>
        <button type="button" class="btn-primary !px-5 !py-2.5 !text-[12px]" :disabled="saving" @click="saveProfile">{{ saving ? 'Saving…' : 'Save' }}</button>
      </template>
    </BaseModal>

    <!-- ═══ Hours & time off modal ═══ -->
    <BaseModal :open="hours.open" :title="`Hours — ${hours.name}`" wide @close="hours.open = false">
      <p class="font-raleway text-[13px] text-ink/65">Working hours must sit inside salon opening hours. Time off blocks the selected dates completely for this person.</p>

      <div class="mt-4 space-y-2">
        <div v-for="h in hours.rows" :key="h.dayOfWeek" class="flex flex-wrap items-center gap-3 rounded-[8px] border border-black/10 px-3.5 py-2.5">
          <label class="flex w-[92px] cursor-pointer items-center gap-2 font-raleway text-[13.5px] font-semibold text-charcoal">
            <input v-model="h.isWorking" type="checkbox" class="h-4 w-4 accent-[#A0886D]" /> {{ DAY_NAMES[h.dayOfWeek].slice(0, 3) }}
          </label>
          <template v-if="h.isWorking">
            <input v-model="h.start" type="time" class="input-field w-[120px] !py-1.5 !text-[13px]" aria-label="Start time" />
            <span class="text-ink/40">→</span>
            <input v-model="h.end" type="time" class="input-field w-[120px] !py-1.5 !text-[13px]" aria-label="End time" />
          </template>
          <span v-else class="font-raleway text-[13px] text-ink/45">Not working</span>
        </div>
      </div>

      <div class="mt-5">
        <p class="input-label">Time off <span class="font-normal normal-case text-ink/50">(full days)</span></p>
        <div class="flex flex-wrap gap-2">
          <input v-model="hours.newTimeOff" type="date" class="input-field !w-auto !py-2 !text-[13.5px]" aria-label="Time off date" />
          <button type="button" class="adm-mini !py-2" @click="addTimeOff">+ Add date</button>
        </div>
        <div v-if="hours.timeOff.length" class="mt-2.5 flex flex-wrap gap-1.5">
          <span v-for="t in hours.timeOff" :key="t.date" class="inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1 font-raleway text-[12.5px] text-charcoal">
            {{ niceDate(t.date) }}
            <button type="button" class="text-ink/40 hover:text-[#96463c]" :aria-label="`Remove ${t.date}`" @click="removeTimeOff(t.date)">
              <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M6 6l12 12M18 6L6 18"/></svg>
            </button>
          </span>
        </div>
        <p v-else class="mt-1.5 font-raleway text-[12.5px] text-ink/50">No time off scheduled.</p>
      </div>

      <p v-if="hours.error" class="mt-3 rounded-[6px] border border-[#e5c5c1] bg-[#F7E8E6] px-3 py-2 font-raleway text-[13px] text-[#96463c]">{{ hours.error }}</p>
      <template #footer>
        <button type="button" class="btn-outline !px-4 !py-2.5 !text-[12px]" :disabled="saving" @click="hours.open = false">Cancel</button>
        <button type="button" class="btn-primary !px-5 !py-2.5 !text-[12px]" :disabled="saving" @click="saveHours">{{ saving ? 'Saving…' : 'Save hours' }}</button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup>
import { reactive, ref, computed, onMounted } from 'vue';
import adminService from '@/services/admin.service.js';
import { apiErrorMessage, apiFieldErrors, assetUrl } from '@/services/api.js';
import { useToast } from '@/composables/useToast.js';
import { DAY_NAMES, DAY_SHORT, hhmmToMinutes, minutesToHHMM } from '@/utils/format.js';
import BaseModal from '@/components/ui/BaseModal.vue';
import ImageUploadField from '@/components/admin/ImageUploadField.vue';

const toast = useToast();
const staff = ref([]);
const serviceTree = ref([]);
const loading = ref(true);
const saving = ref(false);

const modal = reactive({ open: false, id: null, error: '', form: {} });
const hours = reactive({ open: false, id: null, name: '', rows: [], timeOff: [], newTimeOff: '', error: '' });

const hasDay = (m, day) => m.workingHours.some((w) => w.dayOfWeek === day);
function niceDate(iso) { return new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`)); }

async function load() {
  loading.value = true;
  try {
    const [s, cats] = await Promise.all([adminService.listStaff(), adminService.listServices()]);
    staff.value = s;
    serviceTree.value = cats;
  } catch (e) { toast.error(apiErrorMessage(e)); }
  finally { loading.value = false; }
}

/* ── profile ── */
function openModal(m) {
  modal.error = '';
  modal.id = m?.id || null;
  modal.form = m
    ? { name: m.name, title: m.title, bio: m.bio || '', photoUrl: m.photoUrl || '', email: m.email || '', phone: m.phone || '', isActive: m.isActive, sortOrder: m.sortOrder, serviceIds: [...m.serviceIds] }
    : { name: '', title: '', bio: '', photoUrl: '', email: '', phone: '', isActive: true, sortOrder: 0, serviceIds: [] };
  modal.open = true;
}
async function saveProfile() {
  const f = modal.form;
  if (!f.name || f.name.length < 2) { modal.error = 'Please enter a name.'; return; }
  if (!f.title || f.title.length < 2) { modal.error = 'Please enter a title / role.'; return; }
  if (!f.serviceIds.length) { modal.error = 'Select at least one service this person can perform.'; return; }
  saving.value = true;
  modal.error = '';
  const payload = {
    name: f.name, title: f.title, bio: f.bio || null, photoUrl: f.photoUrl || null,
    email: f.email || null, phone: f.phone || null, isActive: !!f.isActive, sortOrder: Number(f.sortOrder) || 0,
    serviceIds: f.serviceIds,
  };
  try {
    if (modal.id) await adminService.updateStaff(modal.id, payload);
    else await adminService.createStaff(payload);
    modal.open = false;
    toast.success(modal.id ? 'Team member updated.' : 'Team member added.');
    await load();
  } catch (e) {
    const fe = apiFieldErrors(e);
    modal.error = Object.values(fe)[0] || apiErrorMessage(e);
  } finally { saving.value = false; }
}
async function toggleActive(m) {
  try {
    await adminService.updateStaff(m.id, { isActive: !m.isActive });
    toast.success(m.isActive ? `${m.name} is no longer bookable.` : `${m.name} is bookable again.`);
    await load();
  } catch (e) { toast.error(apiErrorMessage(e)); }
}

/* ── hours ── */
function openHours(m) {
  hours.id = m.id; hours.name = m.name; hours.error = ''; hours.newTimeOff = '';
  hours.rows = [0, 1, 2, 3, 4, 5, 6].map((d) => {
    const w = m.workingHours.find((x) => x.dayOfWeek === d);
    return { dayOfWeek: d, isWorking: !!w, start: minutesToHHMM(w?.startMinute ?? 600), end: minutesToHHMM(w?.endMinute ?? 1140) };
  });
  hours.timeOff = (m.timeOff || []).map((t) => ({ date: t.date }));
  hours.open = true;
}
function addTimeOff() {
  if (!hours.newTimeOff) return;
  if (!hours.timeOff.some((t) => t.date === hours.newTimeOff)) hours.timeOff.push({ date: hours.newTimeOff });
  hours.newTimeOff = '';
}
function removeTimeOff(date) { hours.timeOff = hours.timeOff.filter((t) => t.date !== date); }
async function saveHours() {
  for (const r of hours.rows) {
    if (!r.isWorking) continue;
    const s = hhmmToMinutes(r.start), e = hhmmToMinutes(r.end);
    if (s == null || e == null || e <= s) { hours.error = `${DAY_NAMES[r.dayOfWeek]}: end time must be after start time.`; return; }
  }
  saving.value = true;
  hours.error = '';
  try {
    await adminService.setStaffHours(hours.id, {
      hours: hours.rows.map((r) => ({ dayOfWeek: r.dayOfWeek, isWorking: r.isWorking, startMinute: r.isWorking ? hhmmToMinutes(r.start) : 0, endMinute: r.isWorking ? hhmmToMinutes(r.end) : 0 })),
      timeOff: hours.timeOff.map((t) => ({ date: t.date, reason: 'Time off' })),
    });
    hours.open = false;
    toast.success('Working hours updated.');
    await load();
  } catch (e) {
    const fe = apiFieldErrors(e);
    hours.error = Object.values(fe)[0] || apiErrorMessage(e);
  } finally { saving.value = false; }
}

onMounted(load);
</script>

<style scoped>
.adm-mini { @apply rounded-[6px] border border-black/10 px-2.5 py-1.5 font-raleway text-[12px] font-semibold text-charcoal transition-colors hover:border-taupe hover:bg-peach/30; }
</style>

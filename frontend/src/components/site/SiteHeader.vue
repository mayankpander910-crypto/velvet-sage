<template>
  <header class="sticky top-0 z-50 bg-white transition-shadow duration-300" :class="scrolled ? 'shadow-[0_2px_18px_rgba(0,0,0,0.06)]' : ''">
    <!-- Desktop header: logo | nav | social+book (source: 139px tall, 1300px container) -->
    <div class="mx-auto hidden w-full max-w-site items-center px-10 lg:flex lg:h-[136px] xl:h-[139px]">
      <!-- Logo -->
      <div class="flex flex-1 items-center">
        <router-link to="/" aria-label="Velvet & Sage Hair Studio — home" class="block">
          <img src="/images/logo.svg" alt="Velvet & Sage Hair Studio" class="h-[120px] w-auto xl:h-[136px]" width="166" height="136" />
        </router-link>
      </div>

      <!-- Nav -->
      <nav aria-label="Primary" class="flex items-center">
        <ul class="flex items-center gap-x-7 font-raleway text-[16px] font-semibold uppercase tracking-[0.02em] text-charcoal">
          <li v-for="item in nav" :key="item.label" class="relative" @mouseenter="item.children && (openDropdown = item.label)" @mouseleave="item.children && (openDropdown = null)">
            <router-link
              v-if="!item.children"
              :to="item.to"
              class="nav-link inline-block py-2 transition-colors duration-200"
              :class="isActive(item) ? 'is-active' : ''"
            >{{ item.label }}</router-link>
            <template v-else>
              <button
                class="nav-link inline-flex items-center gap-1 py-2 transition-colors duration-200"
                :class="isActive(item) || openDropdown === item.label ? 'is-active' : ''"
                :aria-expanded="openDropdown === item.label"
                aria-haspopup="true"
                @click="openDropdown = openDropdown === item.label ? null : item.label"
              >
                {{ item.label }}
                <svg class="h-3.5 w-3.5 transition-transform duration-200" :class="openDropdown === item.label ? 'rotate-180' : ''" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clip-rule="evenodd"/></svg>
              </button>
              <transition
                enter-active-class="transition duration-200 ease-out"
                enter-from-class="opacity-0 translate-y-1"
                leave-active-class="transition duration-150 ease-in"
                leave-to-class="opacity-0 translate-y-1"
              >
                <ul v-if="openDropdown === item.label" class="absolute left-0 top-full z-50 min-w-[170px] border border-black/5 bg-white py-2 shadow-[0_10px_30px_rgba(0,0,0,0.08)]">
                  <li v-for="child in item.children" :key="child.label">
                    <router-link :to="child.to" class="block px-5 py-2 font-raleway text-[14px] font-medium normal-case text-ink transition-colors hover:text-coral" @click="openDropdown = null">{{ child.label }}</router-link>
                  </li>
                </ul>
              </transition>
            </template>
          </li>
        </ul>
      </nav>

      <!-- Social icons + book icon -->
      <div class="flex flex-1 items-center justify-end gap-5">
        <a :href="settings?.instagramUrl || '#'" target="_blank" rel="noopener" aria-label="Instagram" class="text-charcoal transition-colors hover:text-coral">
          <svg class="h-[26px] w-[26px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
        </a>
        <a :href="settings?.facebookUrl || '#'" target="_blank" rel="noopener" aria-label="Facebook" class="text-charcoal transition-colors hover:text-coral">
          <svg class="h-[25px] w-[25px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12.061C22 6.505 17.523 2 12 2S2 6.505 2 12.061c0 5.022 3.657 9.184 8.438 9.939v-7.03h-2.54v-2.909h2.54V9.845c0-2.522 1.492-3.915 3.777-3.915 1.094 0 2.238.197 2.238.197v2.476h-1.26c-1.243 0-1.63.775-1.63 1.571v1.887h2.773l-.443 2.908h-2.33V22c4.78-.755 8.437-4.917 8.437-9.939z"/></svg>
        </a>
        <router-link to="/book" aria-label="Book an appointment" class="text-charcoal transition-colors hover:text-coral">
          <svg class="h-[26px] w-[26px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zm0 16H5V9h14v10zm0-12H5V5h14v2zm-8.09 4.59L9.5 13l-1.41-1.41L7 12.68l2.5 2.5 4.59-4.59-1.41-1.41z"/></svg>
        </router-link>
      </div>
    </div>

    <!-- Mobile header -->
    <div class="flex h-[108px] items-center justify-between px-5 sm:h-[118px] lg:hidden">
      <router-link to="/" aria-label="Velvet & Sage Hair Studio — home">
        <img src="/images/logo.svg" alt="Velvet & Sage Hair Studio" class="h-[92px] w-auto sm:h-[100px]" width="128" height="100" />
      </router-link>
      <button
        class="flex h-11 w-11 flex-col items-center justify-center gap-[6px] rounded-[3px] text-charcoal"
        :aria-expanded="mobileOpen"
        aria-label="Toggle navigation menu"
        @click="mobileOpen = !mobileOpen"
      >
        <span class="block h-[3px] w-8 rounded-full bg-charcoal transition-transform duration-300" :class="mobileOpen ? 'translate-y-[9px] rotate-45' : ''"></span>
        <span class="block h-[3px] w-8 rounded-full bg-charcoal transition-opacity duration-300" :class="mobileOpen ? 'opacity-0' : ''"></span>
        <span class="block h-[3px] w-8 rounded-full bg-charcoal transition-transform duration-300" :class="mobileOpen ? '-translate-y-[9px] -rotate-45' : ''"></span>
      </button>
    </div>

    <!-- Mobile drawer -->
    <transition
      enter-active-class="transition duration-250 ease-out"
      enter-from-class="opacity-0 -translate-y-2"
      leave-active-class="transition duration-200 ease-in"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <nav v-if="mobileOpen" class="border-t border-black/5 bg-white px-5 pb-8 pt-3 shadow-[0_18px_30px_rgba(0,0,0,0.08)] lg:hidden" aria-label="Mobile">
        <ul class="font-raleway text-[16px] font-semibold uppercase tracking-[0.03em] text-charcoal">
          <li v-for="item in nav" :key="item.label" class="border-b border-black/5">
            <template v-if="!item.children">
              <router-link :to="item.to" class="block py-3.5 transition-colors hover:text-coral" :class="isActive(item) ? 'text-coral' : ''" @click="mobileOpen = false">{{ item.label }}</router-link>
            </template>
            <template v-else>
              <div class="py-3.5">{{ item.label }}</div>
              <ul class="-mt-1 pb-3 pl-4 font-medium normal-case text-ink">
                <li v-for="child in item.children" :key="child.label">
                  <router-link :to="child.to" class="block py-2 transition-colors hover:text-coral" @click="mobileOpen = false">{{ child.label }}</router-link>
                </li>
              </ul>
            </template>
          </li>
        </ul>
        <router-link to="/book" class="btn-primary mt-6 w-full" @click="mobileOpen = false">Book an Appointment</router-link>
        <div class="mt-5 flex items-center justify-center gap-6 text-charcoal">
          <a :href="settings?.instagramUrl || '#'" target="_blank" rel="noopener" aria-label="Instagram">
            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
          </a>
          <a :href="settings?.facebookUrl || '#'" target="_blank" rel="noopener" aria-label="Facebook">
            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12.061C22 6.505 17.523 2 12 2S2 6.505 2 12.061c0 5.022 3.657 9.184 8.438 9.939v-7.03h-2.54v-2.909h2.54V9.845c0-2.522 1.492-3.915 3.777-3.915 1.094 0 2.238.197 2.238.197v2.476h-1.26c-1.243 0-1.63.775-1.63 1.571v1.887h2.773l-.443 2.908h-2.33V22c4.78-.755 8.437-4.917 8.437-9.939z"/></svg>
          </a>
          <a :href="`tel:${(settings?.phone || '').replace(/\s/g, '')}`" aria-label="Call the salon">
            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1.02l-2.2 2.2z"/></svg>
          </a>
        </div>
      </nav>
    </transition>
  </header>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useSiteStore } from '@/stores/site.store.js';

const route = useRoute();
const site = useSiteStore();
const settings = computed(() => site.settings);

const mobileOpen = ref(false);
const openDropdown = ref(null);
const scrolled = ref(false);

const nav = [
  { label: 'Home', to: '/' },
  { label: 'About', children: [ { label: 'About Us', to: '/about' }, { label: 'Our Team', to: '/team' } ] },
  { label: 'Our Services', to: '/services' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Contact Us', to: '/contact' },
];

function isActive(item) {
  if (item.to === '/') return route.path === '/';
  if (item.children) return item.children.some((c) => route.path === c.to);
  return route.path.startsWith(item.to);
}

const onScroll = () => { scrolled.value = window.scrollY > 8; };
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }));
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll));
watch(() => route.fullPath, () => { mobileOpen.value = false; openDropdown.value = null; });
</script>

<style scoped>
.nav-link {
  position: relative;
  color: #3f444b;
}
.nav-link:hover,
.nav-link.is-active {
  color: #d9a89e;
}
.nav-link::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: 2px;
  height: 1px;
  width: 0;
  background: #d9a89e;
  transition: width 0.25s ease;
}
.nav-link:hover::after,
.nav-link.is-active::after {
  width: 100%;
}
</style>

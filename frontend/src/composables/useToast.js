import { reactive } from 'vue';

/** Tiny global toast queue — rendered by ToastHost.vue in App.vue */
const state = reactive({ items: [] });
let nextId = 1;

function push(type, message, timeout = 4000) {
  const id = nextId++;
  state.items.push({ id, type, message });
  if (timeout > 0) setTimeout(() => dismiss(id), timeout);
  return id;
}

function dismiss(id) {
  const i = state.items.findIndex((t) => t.id === id);
  if (i >= 0) state.items.splice(i, 1);
}

export function useToast() {
  return {
    state,
    success: (m, t) => push('success', m, t),
    error: (m, t) => push('error', m, t ?? 6000),
    info: (m, t) => push('info', m, t),
    dismiss,
  };
}

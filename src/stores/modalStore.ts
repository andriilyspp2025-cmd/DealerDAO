import { writable } from 'svelte/store';

export type ModalType = 'auth' | 'deposit' | 'declined' | null;

function createModalStore() {
  const { subscribe, set } = writable<ModalType>(null);

  return {
    subscribe,
    open: (modal: ModalType) => set(modal),
    close: () => set(null)
  };
}

export const modalStore = createModalStore();

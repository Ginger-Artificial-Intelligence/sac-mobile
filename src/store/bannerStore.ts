import { create } from 'zustand';

export type BannerMessage = { id: number; chatId: string; title: string; body: string };

type BannerState = {
  banner: BannerMessage | null;
  show: (m: Omit<BannerMessage, 'id'>) => void;
  hide: () => void;
};

let counter = 0;

const LABELS: Record<string, string> = {
  image: '📷 Photo', video: '🎥 Video', audio: '🎤 Voice message', voice: '🎤 Voice message',
  document: '📄 Document', sticker: 'Sticker', location: '📍 Location', contacts: '👤 Contact', template: '📋 Template',
};

/** One line for a message: its text, or a label for media. */
export const previewOf = (m: { text?: string | null; type?: string | null }) =>
  m.text?.trim() || LABELS[String(m.type || '').toLowerCase()] || 'New message';

// The in-app "new message" bubble. A newer message replaces the one on screen.
export const useBannerStore = create<BannerState>((set) => ({
  banner: null,
  show: (m) => set({ banner: { ...m, id: ++counter } }),
  hide: () => set({ banner: null }),
}));

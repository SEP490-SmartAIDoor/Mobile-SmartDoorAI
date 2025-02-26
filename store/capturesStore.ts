import { create } from 'zustand';

interface PhotoData {
  uri: string;
  width: number;
  height: number;
  base64?: string;
  label?: string;
}

interface CapturesState {
  captures: PhotoData[];
  saveCaptures: (captures: PhotoData[]) => void;
  clearCaptures: () => void;
}

export const capturesStore = create<CapturesState>((set) => ({
  captures: [],
  saveCaptures: (captures) => set({ captures }),
  clearCaptures: () => set({ captures: [] }),
}));
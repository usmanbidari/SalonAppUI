import { create } from 'zustand';

const useAppState = create((set) => ({
  projectid: null,
  setProjectId: (projectid) => set({ projectid }),
}));

export default useAppState;

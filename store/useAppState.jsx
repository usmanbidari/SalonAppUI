import * as zustand from 'zustand';
const { create } = zustand;

// Define the initial state and all actions in a single function
const useAppState = create((set) => ({
  // 🐻 State
    projectid:0,
    projectName:'Guest',
 
setProjectId: (id) => set({ projectid: id }),
setProjectName: (name) => set({ projectname: name }),
  // 3. Action to reset state
  resetCart: () => set({ 
    projectid: 0,
    projectName:'Guest',
  }),
}));

export default useAppState;
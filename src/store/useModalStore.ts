import { create } from 'zustand';

import { ModalStep } from '@/components/ui/modals/SneakersModal/types';
import { FoundReference } from '@/modules/catalog';
import { Sneaker } from '@/types/sneaker';

interface ModalStore {
	modalStep: ModalStep;
	isVisible: boolean;
	currentSneaker: Sneaker | null;
	contextSneakers: Sneaker[] | null;
	foundReference: FoundReference | null;

	setModalStep: (step: ModalStep) => void;
	setIsVisible: (isVisible: boolean) => void;
	setCurrentSneaker: (sneaker: Sneaker | null) => void;
	setContextSneakers: (sneakers: Sneaker[] | null) => void;
	setFoundReference: (reference: FoundReference | null) => void;
	resetModalData: () => void;
}

export const useModalStore = create<ModalStore>((set) => ({
	modalStep: 'index' as ModalStep,
	isVisible: false,
	currentSneaker: null,
	contextSneakers: null,
	foundReference: null,

	setModalStep: (step) => {
		set({ modalStep: step });
	},
	setIsVisible: (isVisible) => {
		set((state) => {
			if (state.isVisible === isVisible) return state;
			return { ...state, isVisible };
		});
	},
	setCurrentSneaker: (sneaker) => {
		set({ currentSneaker: sneaker });
	},
	setContextSneakers: (sneakers) => {
		set({ contextSneakers: sneakers });
	},
	setFoundReference: (reference) => set({ foundReference: reference }),
	resetModalData: () => {
		set((state) => ({
			...state,
			currentSneaker: null,
			contextSneakers: null,
			modalStep: 'index',
			foundReference: null,
		}));
	},
}));

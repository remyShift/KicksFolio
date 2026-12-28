import { create } from 'zustand';

import { ModalStep } from '@/components/ui/modals/SneakersModal/types';
import { FoundReference } from '@/modules/catalog';
import { Sneaker } from '@/types/sneaker';
import { SneakerFormData } from '@/validation/sneaker';

interface ModalStore {
	modalStep: ModalStep;
	isVisible: boolean;
	currentSneaker: Sneaker | null;
	contextSneakers: Sneaker[] | null;
	sneakerToAdd: SneakerFormData | null;
	foundReference: FoundReference | null;
	errorMsg: string;
	isLoading: boolean;
	validateForm:
		| (() => Promise<{
				isValid: boolean;
				errorMsg: string;
				data?: SneakerFormData;
		  }>)
		| null;
	clearFormErrors: (() => void) | null;

	setModalStep: (step: ModalStep) => void;
	setIsVisible: (isVisible: boolean) => void;
	setCurrentSneaker: (sneaker: Sneaker | null) => void;
	setContextSneakers: (sneakers: Sneaker[] | null) => void;
	setSneakerToAdd: (sneaker: SneakerFormData | null) => void;
	setFoundReference: (reference: FoundReference | null) => void;
	setErrorMsg: (error: string) => void;
	setIsLoading: (isLoading: boolean) => void;
	setValidateForm: (
		fn:
			| (() => Promise<{
					isValid: boolean;
					errorMsg: string;
					data?: SneakerFormData;
			  }>)
			| null
	) => void;
	setClearFormErrors: (fn: (() => void) | null) => void;
	resetModalData: () => void;
}

export const useModalStore = create<ModalStore>((set, get) => ({
	modalStep: 'index' as ModalStep,
	isVisible: false,
	currentSneaker: null,
	contextSneakers: null,
	sneakerToAdd: null,
	foundReference: null,
	errorMsg: '',
	isLoading: false,
	validateForm: null,
	clearFormErrors: null,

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
	setSneakerToAdd: (sneaker) => set({ sneakerToAdd: sneaker }),
	setFoundReference: (reference) => set({ foundReference: reference }),
	setErrorMsg: (error) => {
		set({ errorMsg: error });
	},
	setIsLoading: (isLoading) => set({ isLoading }),
	setValidateForm: (fn) => set({ validateForm: fn }),
	setClearFormErrors: (fn) => set({ clearFormErrors: fn }),
	resetModalData: () => {
		set((state) => ({
			...state,
			currentSneaker: null,
			contextSneakers: null,
			modalStep: 'index',
			sneakerToAdd: null,
			foundReference: null,
			errorMsg: '',
			isLoading: false,
		}));
	},
}));

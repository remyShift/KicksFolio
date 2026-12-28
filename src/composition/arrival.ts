import { useEffect } from 'react';

import { useTranslation } from 'react-i18next';

import { create } from 'zustand';

import { useMyProfile } from '@/modules/account';
import { toast } from '@/ui/toast';

type Arrival = 'signedIn' | 'signedUp' | 'signedUpWithoutPicture';

const useArrival = create(() => ({ arrival: null as Arrival | null }));

/** Says how someone just got into their account. */
export const announceArrival = (arrival: Arrival) =>
	useArrival.setState({ arrival });

/**
 * Greets who just arrived, once their account is loaded. The screens for
 * signing in cannot do it: they are gone by then.
 */
export function useGreetArrival() {
	const { t } = useTranslation();
	const username = useMyProfile()?.username;
	const arrival = useArrival((state) => state.arrival);

	useEffect(() => {
		if (!username || !arrival) return;
		useArrival.setState({ arrival: null });

		if (arrival === 'signedIn') {
			toast.success(
				t('auth.login.welcomeBack', { name: username }),
				t('auth.login.gladToSeeYou')
			);
		} else if (arrival === 'signedUp') {
			toast.success(
				t('auth.signUp.success'),
				t('auth.signUp.successDescription')
			);
		} else {
			toast.error(
				t('auth.signUp.success'),
				t('auth.signUp.pictureNotSaved')
			);
		}
	}, [username, arrival, t]);
}

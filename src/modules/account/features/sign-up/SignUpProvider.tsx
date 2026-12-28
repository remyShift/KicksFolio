import { createContext, type ReactNode, useContext, useState } from 'react';

import type { Identity } from '../../shared/account-schemas';

type ProfileDraft = { size: string; pictureUri: string };

type SignUpState = {
	/** Null until the first step is filled. */
	identity: Identity | null;
	setIdentity: (identity: Identity) => void;
	/** What was typed in the second step, for when it is opened again. */
	profileDraft: ProfileDraft;
	setProfileDraft: (draft: ProfileDraft) => void;
};

const SignUpContext = createContext<SignUpState | null>(null);

/** Keeps what was typed while going from one step to the other. The password never leaves the memory. */
export function SignUpProvider({ children }: { children: ReactNode }) {
	const [identity, setIdentity] = useState<Identity | null>(null);
	const [profileDraft, setProfileDraft] = useState<ProfileDraft>({
		size: '',
		pictureUri: '',
	});

	return (
		<SignUpContext
			value={{ identity, setIdentity, profileDraft, setProfileDraft }}
		>
			{children}
		</SignUpContext>
	);
}

export function useSignUp(): SignUpState {
	const state = useContext(SignUpContext);
	if (!state) throw new Error('SignUpProvider is missing');
	return state;
}

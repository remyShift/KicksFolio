import { useTranslation } from 'react-i18next';

import { AuthValidator } from '@/domain/AuthValidator';
import { authValidatorProxy } from '@/tech/proxy/AuthValidatorProxy';

export function useAuthValidation() {
	const { t } = useTranslation();

	const authValidator = new AuthValidator(authValidatorProxy);

	const checkUsernameExists = async (
		username: string
	): Promise<string | null> => {
		if (!username || username.length < 3) return null;

		return authValidator
			.checkUsernameExists(username)
			.then((exists) => {
				if (exists) {
					return t('auth.form.username.error.exists');
				}
				return null;
			})
			.catch((error) => {
				console.error('Error checking username:', error);
				return null;
			});
	};

	return { checkUsernameExists };
}

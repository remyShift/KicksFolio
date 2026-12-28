import WelcomeScreen from '@/composition/welcome/WelcomeScreen';
import { LegalLinks } from '@/support/LegalLinks';

export default function Welcome() {
	return (
		<>
			<WelcomeScreen />
			<LegalLinks />
		</>
	);
}

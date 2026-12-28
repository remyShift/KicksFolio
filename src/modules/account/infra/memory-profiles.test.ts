import { createMemoryProfiles } from './memory-profiles';
import { itBehavesLikeProfiles } from './profiles.contract';

describe('in-memory profiles', () => {
	itBehavesLikeProfiles(async () => ({
		profiles: createMemoryProfiles(),
		ids: ['ada', 'bob'],
	}));
});

import { UserInfo } from '@/types/user';

export const mockSupabaseUser: UserInfo = {
	id: 'test-user-id',
	email: 'test@example.com',
	username: 'testuser',
	sneaker_size: 42,
	profile_picture: 'test-avatar.jpg',
	created_at: '2023-01-01T00:00:00Z',
	updated_at: '2023-01-01T00:00:00Z',
	instagram_username: '@testuser',
	social_media_visibility: true,
};

export const createMockError = (message: string) => {
	return new Error(message);
};

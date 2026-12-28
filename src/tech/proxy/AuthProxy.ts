import { supabase } from '@/config/supabase/supabase';
import { AuthProviderInterface } from '@/domain/Auth';
import { UserInfo } from '@/types/user';

export class AuthProxy implements AuthProviderInterface {
	async deleteUser(userId: string) {
		const { error } = await supabase
			.from('users')
			.delete()
			.eq('id', userId);
		if (error) throw error;

		const { error: authError } = await supabase.rpc('delete_user_account', {
			user_id: userId,
		});
		if (authError) throw authError;

		await supabase.auth.signOut();

		return true;
	}

	async getCurrentUser() {
		const { data: session, error: sessionError } =
			await supabase.auth.getUser();
		if (sessionError) throw sessionError;

		const { data, error } = await supabase
			.from('users')
			.select('*')
			.eq('id', session.user.id)
			.single();
		if (error) throw error;
		return data;
	}

	async updateProfile(userId: string, userData: Partial<UserInfo>) {
		const { data, error } = await supabase
			.from('users')
			.update(userData)
			.eq('id', userId)
			.select()
			.single();

		if (error) {
			throw error;
		}

		return {
			...data,
			profile_picture_url: data.profile_picture,
		};
	}
}

export const authProxy = new AuthProxy();

import { useState } from 'react';

import { useTranslation } from 'react-i18next';

import { router } from 'expo-router';

import { useSession } from '@/contexts/authContext';
import { Auth } from '@/domain/Auth';
import { ImageStorage } from '@/domain/ImageStorage';
import { authProxy } from '@/tech/proxy/AuthProxy';
import { imageStorageProxy } from '@/tech/proxy/ImageProxy';
import { UpdateUserData } from '@/types/auth';

export const useAuth = () => {
	const [errorMsg, setErrorMsg] = useState('');
	const { setUser, clearUserData } = useSession();
	const { t } = useTranslation();

	const auth = new Auth(authProxy);

	const imageHandler = new ImageStorage(imageStorageProxy);

	const logout = async () => {
		return auth
			.signOut()
			.then(() => {
				return true;
			})
			.catch((error) => {
				setErrorMsg('Error during logout.');
				return false;
			});
	};

	const clearError = () => {
		setErrorMsg('');
	};

	const updateUser = async (
		userId: string,
		profileData: Partial<UpdateUserData>
	) => {
		let newProfileData = { ...profileData };

		return Promise.resolve()
			.then(() => {
				if (
					newProfileData.profile_picture &&
					(newProfileData.profile_picture.startsWith('file://') ||
						newProfileData.profile_picture.startsWith(
							'/private/var/mobile/'
						) ||
						newProfileData.profile_picture.startsWith(
							'/data/user/'
						) ||
						!newProfileData.profile_picture.startsWith('http'))
				) {
					return auth
						.getCurrentUser()
						.then((currentUser) => {
							if (currentUser?.profile_picture) {
								return imageHandler
									.extractFilePathFromUrl(
										currentUser.profile_picture,
										'profiles'
									)
									.then((oldFilePath) => {
										if (oldFilePath) {
											return imageHandler
												.delete('profiles', oldFilePath)
												.then((deleted) => {
													if (!deleted) {
														console.warn(
															'Could not delete old profile picture'
														);
													}
													return deleted;
												});
										}
										return Promise.resolve(true);
									});
							}
							return Promise.resolve(true);
						})
						.then(() => {
							return imageHandler.uploadProfile(
								newProfileData.profile_picture!,
								userId
							);
						})
						.then((uploadResult) => {
							if (uploadResult.success && uploadResult.url) {
								newProfileData.profile_picture =
									uploadResult.url;
							} else {
								delete newProfileData.profile_picture;
								console.error(
									'❌ useAuth.updateUser: Failed to upload profile picture:',
									uploadResult.error
								);
								throw new Error(
									'Failed to upload profile picture'
								);
							}
						});
				}
			})
			.then(() => {
				return auth.updateProfile(userId, newProfileData);
			})
			.then((updatedUser) => {
				setUser(updatedUser as any);
				router.replace('/(app)/(tabs)/profile');
				return { user: updatedUser };
			})
			.catch((error) => {
				console.error('❌ useAuth.updateUser: Error occurred:', error);
				setErrorMsg('Error updating profile.');
				throw error;
			});
	};

	const deleteAccount = async (userId: string) => {
		return imageHandler
			.deleteAll(userId)
			.then((filesDeleted) => {
				if (!filesDeleted) {
					console.warn(
						'[useAuth] Some files could not be deleted, but continuing with account deletion'
					);
				}

				return auth.deleteUser(userId);
			})
			.then(() => {
				clearUserData();
				return true;
			})
			.catch((error: unknown) => {
				console.error('❌ Error deleting account:', error);
				throw error;
			});
	};

	const getUser = async () => {
		return auth
			.getCurrentUser()
			.then((user) => {
				return user;
			})
			.catch((error) => {
				setErrorMsg(`Error getting user profile: ${error}`);
				return null;
			});
	};

	const signInWithApple = async () => {
		return auth
			.signInWithApple()
			.then((result) => {
				return result.user;
			})
			.catch((error) => {
				setErrorMsg(
					`${t('auth.error.appleSignIn')} : ${error.message}`
				);
				throw error;
			});
	};

	const signInWithGoogle = async () => {
		return auth
			.signInWithGoogle()
			.then((result) => {
				return result.user;
			})
			.catch((error) => {
				setErrorMsg(
					`${t('auth.error.googleSignIn')} : ${error.message}`
				);
				throw error;
			});
	};

	return {
		logout,
		clearError,
		updateUser,
		deleteAccount,
		getUser,
		signInWithApple,
		signInWithGoogle,
		errorMsg,
	};
};

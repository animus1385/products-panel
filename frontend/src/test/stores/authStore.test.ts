import { useAuthStore } from '@/stores/authStore'
import axios from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем axios
vi.mock('axios')
const mockedAxios = vi.mocked(axios)

describe('AuthStore', () => {
	beforeEach(() => {
		setActivePinia(createPinia())
		vi.clearAllMocks()
		localStorage.clear()
	})

	describe('login', () => {
		it('должен успешно войти в систему', async () => {
			const authStore = useAuthStore()
			const loginData = {
				email: 'test@example.com',
				password: 'password123',
			}

			const mockResponse = {
				data: {
					user: {
						id: 'user-id',
						email: loginData.email,
						firstName: 'Тест',
						lastName: 'Пользователь',
					},
					token: 'jwt-token',
				},
			}

			mockedAxios.post.mockResolvedValue(mockResponse)

			await authStore.login(loginData)

			expect(authStore.isAuthenticated).toBe(true)
			expect(authStore.user).toEqual(mockResponse.data.user)
			expect(localStorage.getItem('auth_token')).toBe(mockResponse.data.token)
			expect(localStorage.getItem('user')).toBe(JSON.stringify(mockResponse.data.user))
		})

		it('должен обработать ошибку входа', async () => {
			const authStore = useAuthStore()
			const loginData = {
				email: 'test@example.com',
				password: 'wrongpassword',
			}

			const mockError = {
				response: {
					status: 401,
					data: {
						error: 'Неверный email или пароль',
					},
				},
			}

			mockedAxios.post.mockRejectedValue(mockError)

			await expect(authStore.login(loginData)).rejects.toThrow('Неверный email или пароль')
			expect(authStore.isAuthenticated).toBe(false)
			expect(authStore.user).toBeNull()
		})

		it('должен обработать сетевую ошибку', async () => {
			const authStore = useAuthStore()
			const loginData = {
				email: 'test@example.com',
				password: 'password123',
			}

			mockedAxios.post.mockRejectedValue(new Error('Network Error'))

			await expect(authStore.login(loginData)).rejects.toThrow('Network Error')
			expect(authStore.isAuthenticated).toBe(false)
		})
	})

	describe('register', () => {
		it('должен успешно зарегистрировать пользователя', async () => {
			const authStore = useAuthStore()
			const registerData = {
				email: 'test@example.com',
				password: 'password123',
				firstName: 'Тест',
				lastName: 'Пользователь',
			}

			const mockResponse = {
				data: {
					user: {
						id: 'user-id',
						email: registerData.email,
						firstName: registerData.firstName,
						lastName: registerData.lastName,
					},
					token: 'jwt-token',
				},
			}

			mockedAxios.post.mockResolvedValue(mockResponse)

			await authStore.register(registerData)

			expect(authStore.isAuthenticated).toBe(true)
			expect(authStore.user).toEqual(mockResponse.data.user)
			expect(localStorage.getItem('auth_token')).toBe(mockResponse.data.token)
		})

		it('должен обработать ошибку регистрации', async () => {
			const authStore = useAuthStore()
			const registerData = {
				email: 'test@example.com',
				password: 'password123',
			}

			const mockError = {
				response: {
					status: 400,
					data: {
						error: 'Пользователь уже существует',
					},
				},
			}

			mockedAxios.post.mockRejectedValue(mockError)

			await expect(authStore.register(registerData)).rejects.toThrow('Пользователь уже существует')
			expect(authStore.isAuthenticated).toBe(false)
		})
	})

	describe('logout', () => {
		it('должен успешно выйти из системы', () => {
			const authStore = useAuthStore()

			// Устанавливаем состояние авторизации
			authStore.setAuth({
				user: {
					id: 'user-id',
					email: 'test@example.com',
				},
				token: 'jwt-token',
			})

			expect(authStore.isAuthenticated).toBe(true)

			authStore.logout()

			expect(authStore.isAuthenticated).toBe(false)
			expect(authStore.user).toBeNull()
			expect(localStorage.getItem('auth_token')).toBeNull()
			expect(localStorage.getItem('user')).toBeNull()
		})
	})

	describe('setAuth', () => {
		it('должен установить данные авторизации', () => {
			const authStore = useAuthStore()
			const authData = {
				user: {
					id: 'user-id',
					email: 'test@example.com',
					firstName: 'Тест',
					lastName: 'Пользователь',
				},
				token: 'jwt-token',
			}

			authStore.setAuth(authData)

			expect(authStore.isAuthenticated).toBe(true)
			expect(authStore.user).toEqual(authData.user)
			expect(localStorage.getItem('auth_token')).toBe(authData.token)
			expect(localStorage.getItem('user')).toBe(JSON.stringify(authData.user))
		})
	})

	describe('clearAuth', () => {
		it('должен очистить данные авторизации', () => {
			const authStore = useAuthStore()

			// Устанавливаем состояние авторизации
			authStore.setAuth({
				user: {
					id: 'user-id',
					email: 'test@example.com',
				},
				token: 'jwt-token',
			})

			authStore.clearAuth()

			expect(authStore.isAuthenticated).toBe(false)
			expect(authStore.user).toBeNull()
			expect(localStorage.getItem('auth_token')).toBeNull()
			expect(localStorage.getItem('user')).toBeNull()
		})
	})

	describe('updateUser', () => {
		it('должен обновить данные пользователя', () => {
			const authStore = useAuthStore()

			// Устанавливаем начальное состояние
			authStore.setAuth({
				user: {
					id: 'user-id',
					email: 'test@example.com',
					firstName: 'Старое имя',
					lastName: 'Старая фамилия',
				},
				token: 'jwt-token',
			})

			const updatedUser = {
				id: 'user-id',
				email: 'test@example.com',
				firstName: 'Новое имя',
				lastName: 'Новая фамилия',
			}

			authStore.updateUser(updatedUser)

			expect(authStore.user).toEqual(updatedUser)
			expect(localStorage.getItem('user')).toBe(JSON.stringify(updatedUser))
		})
	})

	describe('восстановление состояния из localStorage', () => {
		it('должен восстановить состояние авторизации из localStorage', () => {
			const userData = {
				id: 'user-id',
				email: 'test@example.com',
				firstName: 'Тест',
				lastName: 'Пользователь',
			}

			localStorage.setItem('auth_token', 'jwt-token')
			localStorage.setItem('user', JSON.stringify(userData))

			const authStore = useAuthStore()

			expect(authStore.isAuthenticated).toBe(true)
			expect(authStore.user).toEqual(userData)
		})

		it('должен остаться неавторизованным если нет данных в localStorage', () => {
			const authStore = useAuthStore()

			expect(authStore.isAuthenticated).toBe(false)
			expect(authStore.user).toBeNull()
		})
	})
})

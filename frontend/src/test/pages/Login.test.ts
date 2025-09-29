import Login from '@/pages/Login.vue'
import { useAuthStore } from '@/stores/authStore'
import { mount } from '@vue/test-utils'
import axios from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем axios
vi.mock('axios')
const mockedAxios = vi.mocked(axios)

// Мокаем router
const mockPush = vi.fn()
vi.mock('vue-router', () => ({
	useRouter: () => ({
		push: mockPush,
	}),
}))

describe('Login.vue', () => {
	let wrapper: any
	let authStore: any

	beforeEach(() => {
		setActivePinia(createPinia())
		authStore = useAuthStore()

		wrapper = mount(Login, {
			global: {
				plugins: [createPinia()],
			},
		})

		vi.clearAllMocks()
	})

	it('должен отрендерить форму входа', () => {
		expect(wrapper.find('form').exists()).toBe(true)
		expect(wrapper.find('input[type="email"]').exists()).toBe(true)
		expect(wrapper.find('input[type="password"]').exists()).toBe(true)
		expect(wrapper.find('button[type="submit"]').exists()).toBe(true)
	})

	it('должен валидировать обязательные поля', async () => {
		const submitButton = wrapper.find('button[type="submit"]')
		await submitButton.trigger('click')

		// Проверяем, что форма не отправлена без данных
		expect(mockedAxios.post).not.toHaveBeenCalled()
	})

	it('должен успешно войти в систему', async () => {
		const emailInput = wrapper.find('input[type="email"]')
		const passwordInput = wrapper.find('input[type="password"]')
		const submitButton = wrapper.find('button[type="submit"]')

		// Заполняем форму
		await emailInput.setValue('test@example.com')
		await passwordInput.setValue('password123')

		// Мокаем успешный ответ
		const mockResponse = {
			data: {
				user: {
					id: 'user-id',
					email: 'test@example.com',
				},
				token: 'jwt-token',
			},
		}

		mockedAxios.post.mockResolvedValue(mockResponse)

		// Отправляем форму
		await submitButton.trigger('click')

		// Проверяем, что был вызван метод login
		expect(mockedAxios.post).toHaveBeenCalledWith('/auth/login', {
			email: 'test@example.com',
			password: 'password123',
		})
	})

	it('должен обработать ошибку входа', async () => {
		const emailInput = wrapper.find('input[type="email"]')
		const passwordInput = wrapper.find('input[type="password"]')
		const submitButton = wrapper.find('button[type="submit"]')

		await emailInput.setValue('test@example.com')
		await passwordInput.setValue('wrongpassword')

		// Мокаем ошибку
		mockedAxios.post.mockRejectedValue({
			response: {
				status: 401,
				data: {
					error: 'Неверный email или пароль',
				},
			},
		})

		await submitButton.trigger('click')

		// Проверяем, что ошибка отображается
		await wrapper.vm.$nextTick()
		expect(wrapper.text()).toContain('Неверный email или пароль')
	})

	it('должен показать состояние загрузки', async () => {
		const emailInput = wrapper.find('input[type="email"]')
		const passwordInput = wrapper.find('input[type="password"]')
		const submitButton = wrapper.find('button[type="submit"]')

		await emailInput.setValue('test@example.com')
		await passwordInput.setValue('password123')

		// Мокаем медленный ответ
		mockedAxios.post.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)))

		await submitButton.trigger('click')

		// Проверяем состояние загрузки
		expect(wrapper.vm.loading).toBe(true)
		expect(submitButton.attributes('disabled')).toBeDefined()
	})

	it('должен перейти на страницу регистрации', async () => {
		const registerLink = wrapper.find('a[href="/register"]')
		await registerLink.trigger('click')

		expect(mockPush).toHaveBeenCalledWith('/register')
	})
})

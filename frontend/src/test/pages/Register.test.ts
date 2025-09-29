import Register from '@/pages/Register.vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем router
const mockPush = vi.fn()
vi.mock('vue-router', () => ({
	useRouter: () => ({
		push: mockPush,
	}),
}))

// Мокаем authStore
const mockAuthStore = {
	register: vi.fn(),
}

vi.mock('@/stores/authStore', () => ({
	useAuthStore: () => mockAuthStore,
}))

describe('Register.vue', () => {
	let wrapper: any

	beforeEach(() => {
		setActivePinia(createPinia())
		vi.clearAllMocks()

		wrapper = mount(Register, {
			global: {
				plugins: [createPinia()],
				stubs: {
					RouterLink: {
						template: '<a><slot /></a>',
						props: ['to'],
					},
				},
			},
		})
	})

	it('должен отрендерить заголовок формы', () => {
		expect(wrapper.find('h2').text()).toBe('Регистрация')
	})

	it('должен отрендерить поля формы', () => {
		expect(wrapper.find('#email').exists()).toBe(true)
		expect(wrapper.find('#password').exists()).toBe(true)
		expect(wrapper.find('#confirmPassword').exists()).toBe(true)
		expect(wrapper.find('button[type="submit"]').exists()).toBe(true)
	})

	it('должен показать состояние загрузки', async () => {
		wrapper.vm.loading = true
		await wrapper.vm.$nextTick()

		const submitButton = wrapper.find('button[type="submit"]')
		expect(submitButton.attributes('disabled')).toBeDefined()
		expect(submitButton.text()).toBe('Создание аккаунта...')
	})

	it('должен валидировать обязательные поля', () => {
		const isValid = wrapper.vm.validateForm()
		expect(isValid).toBe(false)
		expect(wrapper.vm.errors.email).toBe('Email обязателен')
		expect(wrapper.vm.errors.password).toBe('Пароль обязателен')
	})

	it('должен валидировать формат email', () => {
		wrapper.vm.form.email = 'invalid-email'
		wrapper.vm.form.password = 'password123'
		wrapper.vm.form.confirmPassword = 'password123'

		const isValid = wrapper.vm.validateForm()
		expect(isValid).toBe(false)
		expect(wrapper.vm.errors.email).toBe('Email неверный')
	})

	it('должен валидировать длину пароля', () => {
		wrapper.vm.form.email = 'test@example.com'
		wrapper.vm.form.password = '123'
		wrapper.vm.form.confirmPassword = '123'

		const isValid = wrapper.vm.validateForm()
		expect(isValid).toBe(false)
		expect(wrapper.vm.errors.password).toBe('Пароль должен содержать минимум 6 символов')
	})

	it('должен валидировать совпадение паролей', () => {
		wrapper.vm.form.email = 'test@example.com'
		wrapper.vm.form.password = 'password123'
		wrapper.vm.form.confirmPassword = 'different123'

		const isValid = wrapper.vm.validateForm()
		expect(isValid).toBe(false)
		expect(wrapper.vm.errors.confirmPassword).toBe('Пароли не совпадают')
	})

	it('должен успешно зарегистрировать пользователя', async () => {
		wrapper.vm.form.email = 'test@example.com'
		wrapper.vm.form.password = 'password123'
		wrapper.vm.form.confirmPassword = 'password123'

		mockAuthStore.register.mockResolvedValue({})

		const form = wrapper.find('.auth-form')
		await form.trigger('submit')

		expect(mockAuthStore.register).toHaveBeenCalledWith('test@example.com', 'password123')
		expect(mockPush).toHaveBeenCalledWith('/')
	})

	it('должен обработать ошибку регистрации', async () => {
		wrapper.vm.form.email = 'test@example.com'
		wrapper.vm.form.password = 'password123'
		wrapper.vm.form.confirmPassword = 'password123'

		const mockError = {
			response: {
				data: {
					error: 'Пользователь уже существует',
				},
			},
		}

		mockAuthStore.register.mockRejectedValue(mockError)

		const form = wrapper.find('.auth-form')
		await form.trigger('submit')

		expect(wrapper.vm.errors.email).toBe('Пользователь уже существует')
	})

	it('должен показать ссылку на вход', () => {
		expect(wrapper.find('.auth-link').text()).toContain('Уже есть аккаунт?')
		expect(wrapper.find('a').attributes('href')).toBe('/login')
	})

	it('должен очистить ошибки при валидации', () => {
		wrapper.vm.errors.email = 'Ошибка'
		wrapper.vm.errors.password = 'Ошибка'

		wrapper.vm.validateForm()

		expect(wrapper.vm.errors.email).toBeUndefined()
		expect(wrapper.vm.errors.password).toBeUndefined()
	})

	it('должен не отправлять форму при невалидных данных', async () => {
		wrapper.vm.form.email = ''
		wrapper.vm.form.password = ''

		const form = wrapper.find('.auth-form')
		await form.trigger('submit')

		expect(mockAuthStore.register).not.toHaveBeenCalled()
	})

	it('должен обработать сетевую ошибку', async () => {
		wrapper.vm.form.email = 'test@example.com'
		wrapper.vm.form.password = 'password123'
		wrapper.vm.form.confirmPassword = 'password123'

		mockAuthStore.register.mockRejectedValue(new Error('Network Error'))

		const form = wrapper.find('.auth-form')
		await form.trigger('submit')

		expect(wrapper.vm.errors.email).toBe('Ошибка регистрации')
	})

	it('должен установить loading в false после регистрации', async () => {
		wrapper.vm.form.email = 'test@example.com'
		wrapper.vm.form.password = 'password123'
		wrapper.vm.form.confirmPassword = 'password123'

		mockAuthStore.register.mockResolvedValue({})

		const form = wrapper.find('.auth-form')
		await form.trigger('submit')

		expect(wrapper.vm.loading).toBe(false)
	})

	it('должен установить loading в false после ошибки', async () => {
		wrapper.vm.form.email = 'test@example.com'
		wrapper.vm.form.password = 'password123'
		wrapper.vm.form.confirmPassword = 'password123'

		mockAuthStore.register.mockRejectedValue(new Error('Error'))

		const form = wrapper.find('.auth-form')
		await form.trigger('submit')

		expect(wrapper.vm.loading).toBe(false)
	})
})

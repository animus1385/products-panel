import Profile from '@/pages/Profile.vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем authStore
const mockAuthStore = {
	user: {
		id: 'user-id',
		email: 'test@example.com',
		firstName: 'Тест',
		lastName: 'Пользователь',
		phone: '+7 (999) 123-45-67',
		street: 'ул. Тестовая, 1',
		city: 'Москва',
		postalCode: '123456',
		country: 'Россия',
		createdAt: '2023-01-01T00:00:00Z',
		updatedAt: '2023-01-02T00:00:00Z',
	},
	getProfile: vi.fn(),
	updateProfile: vi.fn(),
}

vi.mock('@/stores/authStore', () => ({
	useAuthStore: () => mockAuthStore,
}))

describe('Profile.vue', () => {
	let wrapper: any

	beforeEach(() => {
		setActivePinia(createPinia())
		vi.clearAllMocks()

		wrapper = mount(Profile, {
			global: {
				plugins: [createPinia()],
			},
		})
	})

	it('должен отрендерить заголовок страницы', () => {
		expect(wrapper.find('h1').text()).toBe('👤 Личный кабинет')
		expect(wrapper.find('.subtitle').text()).toBe('Управление профилем и настройками')
	})

	it('должен показать состояние загрузки', async () => {
		wrapper.vm.loading = true
		await wrapper.vm.$nextTick()

		expect(wrapper.find('.loading-state').exists()).toBe(true)
		expect(wrapper.text()).toContain('Загрузка профиля...')
	})

	it('должен отрендерить форму редактирования профиля', () => {
		expect(wrapper.find('.profile-form').exists()).toBe(true)
		expect(wrapper.find('#firstName').exists()).toBe(true)
		expect(wrapper.find('#lastName').exists()).toBe(true)
		expect(wrapper.find('#email').exists()).toBe(true)
		expect(wrapper.find('#phone').exists()).toBe(true)
		expect(wrapper.find('#street').exists()).toBe(true)
		expect(wrapper.find('#city').exists()).toBe(true)
		expect(wrapper.find('#postalCode').exists()).toBe(true)
		expect(wrapper.find('#country').exists()).toBe(true)
	})

	it('должен отрендерить информацию о профиле', () => {
		expect(wrapper.find('.stats-content').exists()).toBe(true)
		expect(wrapper.text()).toContain('Статус аккаунта')
		expect(wrapper.text()).toContain('Дата регистрации')
		expect(wrapper.text()).toContain('Последнее обновление')
		expect(wrapper.text()).toContain('Email подтвержден')
	})

	it('должен загрузить профиль при монтировании', () => {
		expect(mockAuthStore.getProfile).toHaveBeenCalled()
	})

	it('должен заполнить форму данными пользователя', async () => {
		await wrapper.vm.loadProfile()

		expect(wrapper.vm.profileForm.firstName).toBe('Тест')
		expect(wrapper.vm.profileForm.lastName).toBe('Пользователь')
		expect(wrapper.vm.profileForm.email).toBe('test@example.com')
		expect(wrapper.vm.profileForm.phone).toBe('+7 (999) 123-45-67')
		expect(wrapper.vm.profileForm.street).toBe('ул. Тестовая, 1')
		expect(wrapper.vm.profileForm.city).toBe('Москва')
		expect(wrapper.vm.profileForm.postalCode).toBe('123456')
		expect(wrapper.vm.profileForm.country).toBe('Россия')
	})

	it('должен обновить профиль при отправке формы', async () => {
		const form = wrapper.find('.profile-form')
		await form.trigger('submit')

		expect(mockAuthStore.updateProfile).toHaveBeenCalledWith(wrapper.vm.profileForm)
	})

	it('должен показать состояние обновления', async () => {
		wrapper.vm.updating = true
		await wrapper.vm.$nextTick()

		const submitButton = wrapper.find('button[type="submit"]')
		expect(submitButton.attributes('disabled')).toBeDefined()
		expect(submitButton.text()).toContain('Сохранение...')
	})

	it('должен сбросить форму', () => {
		// Изменяем форму
		wrapper.vm.profileForm.firstName = 'Новое имя'
		wrapper.vm.profileForm.lastName = 'Новая фамилия'

		// Сбрасываем форму
		wrapper.vm.resetForm()

		expect(wrapper.vm.profileForm.firstName).toBe('Тест')
		expect(wrapper.vm.profileForm.lastName).toBe('Пользователь')
	})

	it('должен правильно форматировать даты', () => {
		expect(wrapper.vm.formatDate('2023-01-01T00:00:00Z')).toBe('1 января 2023 г.')
		expect(wrapper.vm.formatDate(undefined)).toBe('Не указано')
	})

	it('должен отключить поле email', () => {
		const emailInput = wrapper.find('#email')
		expect(emailInput.attributes('disabled')).toBeDefined()
		expect(emailInput.classes()).toContain('disabled')
	})

	it('должен показать заметку о поле email', () => {
		expect(wrapper.find('.field-note').text()).toBe('Email нельзя изменить')
	})

	it('должен обработать ошибку загрузки профиля', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		mockAuthStore.getProfile.mockRejectedValue(new Error('Ошибка загрузки'))

		await wrapper.vm.loadProfile()

		expect(consoleErrorSpy).toHaveBeenCalledWith('Ошибка загрузки профиля:', expect.any(Error))

		consoleErrorSpy.mockRestore()
	})

	it('должен обработать ошибку обновления профиля', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		mockAuthStore.updateProfile.mockRejectedValue(new Error('Ошибка обновления'))

		await wrapper.vm.updateProfile()

		expect(consoleErrorSpy).toHaveBeenCalledWith('Ошибка обновления профиля:', expect.any(Error))

		consoleErrorSpy.mockRestore()
	})

	it('должен перезагрузить профиль после обновления', async () => {
		const loadProfileSpy = vi.spyOn(wrapper.vm, 'loadProfile')

		await wrapper.vm.updateProfile()

		expect(loadProfileSpy).toHaveBeenCalled()
	})

	it('должен установить loading в false после загрузки', async () => {
		await wrapper.vm.loadProfile()

		expect(wrapper.vm.loading).toBe(false)
	})

	it('должен установить updating в false после обновления', async () => {
		await wrapper.vm.updateProfile()

		expect(wrapper.vm.updating).toBe(false)
	})

	it('должен отрендерить кнопки действий', () => {
		const buttons = wrapper.findAll('button')
		expect(buttons).toHaveLength(2)

		expect(buttons[0].text()).toContain('Сохранить изменения')
		expect(buttons[1].text()).toContain('Сбросить')
	})

	it('должен показать статус аккаунта как активный', () => {
		const statusBadge = wrapper.find('.stat-badge.active')
		expect(statusBadge.text()).toBe('Активен')
	})

	it('должен показать подтверждение email', () => {
		const emailBadge = wrapper.findAll('.stat-badge.active')[1]
		expect(emailBadge.text()).toBe('Да')
	})

	it('должен обработать случай когда пользователь не найден', async () => {
		mockAuthStore.user = null

		wrapper = mount(Profile, {
			global: {
				plugins: [createPinia()],
			},
		})

		await wrapper.vm.loadProfile()

		expect(wrapper.vm.profileForm.firstName).toBe('')
		expect(wrapper.vm.profileForm.lastName).toBe('')
		expect(wrapper.vm.profileForm.email).toBe('')
	})

	it('должен обработать случай когда поля пользователя пустые', async () => {
		mockAuthStore.user = {
			id: 'user-id',
			email: 'test@example.com',
		}

		wrapper = mount(Profile, {
			global: {
				plugins: [createPinia()],
			},
		})

		await wrapper.vm.loadProfile()

		expect(wrapper.vm.profileForm.firstName).toBe('')
		expect(wrapper.vm.profileForm.lastName).toBe('')
		expect(wrapper.vm.profileForm.phone).toBe('')
	})
})

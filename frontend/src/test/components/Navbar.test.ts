import Navbar from '@/components/Navbar/Navbar.vue'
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
	user: {
		id: 'user-id',
		email: 'test@example.com',
		firstName: 'Тест',
		lastName: 'Пользователь',
	},
	logout: vi.fn(),
}

vi.mock('@/stores/authStore', () => ({
	useAuthStore: () => mockAuthStore,
}))

describe('Navbar.vue', () => {
	let wrapper: any

	beforeEach(() => {
		setActivePinia(createPinia())
		vi.clearAllMocks()

		wrapper = mount(Navbar, {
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

	it('должен отрендерить логотип и название', () => {
		expect(wrapper.find('.header__brand-link').exists()).toBe(true)
		expect(wrapper.find('.header__brand-icon').text()).toBe('📦')
		expect(wrapper.find('h2').text()).toBe('Упр. Заказами')
	})

	it('должен отрендерить основные ссылки навигации', () => {
		const navLinks = wrapper.findAll('.header__link')
		expect(navLinks).toHaveLength(3)

		expect(navLinks[0].text()).toContain('Панель управления')
		expect(navLinks[1].text()).toContain('Заказы')
		expect(navLinks[2].text()).toContain('Аналитика')
	})

	it('должен отрендерить информацию о пользователе', () => {
		expect(wrapper.find('.header__user-name').text()).toBe('Тест Пользователь')
		expect(wrapper.find('.header__user-email').text()).toBe('test@example.com')
		expect(wrapper.find('.header__user-avatar').text()).toBe('ТП')
	})

	it('должен показать выпадающее меню пользователя при клике', async () => {
		const userInfo = wrapper.find('.header__user-info')
		await userInfo.trigger('click')

		expect(wrapper.find('.header__user-dropdown').exists()).toBe(true)
		expect(wrapper.find('.header__dropdown-arrow').classes()).toContain('open')
	})

	it('должен скрыть выпадающее меню при повторном клике', async () => {
		const userInfo = wrapper.find('.header__user-info')

		// Открываем меню
		await userInfo.trigger('click')
		expect(wrapper.find('.header__user-dropdown').exists()).toBe(true)

		// Закрываем меню
		await userInfo.trigger('click')
		expect(wrapper.find('.header__user-dropdown').exists()).toBe(false)
	})

	it('должен показать мобильное меню при клике на гамбургер', async () => {
		const mobileToggle = wrapper.find('.header__mobile-menu-toggle')
		await mobileToggle.trigger('click')

		expect(wrapper.find('.header__mobile-menu').exists()).toBe(true)
		expect(wrapper.find('.header__hamburger').classes()).toContain('active')
	})

	it('должен закрыть мобильное меню при повторном клике', async () => {
		const mobileToggle = wrapper.find('.mobile-menu-toggle')

		// Открываем меню
		await mobileToggle.trigger('click')
		expect(wrapper.find('.mobile-menu').exists()).toBe(true)

		// Закрываем меню
		await mobileToggle.trigger('click')
		expect(wrapper.find('.mobile-menu').exists()).toBe(false)
	})

	it('должен обработать выход из системы', async () => {
		const logoutButton = wrapper.find('.logout')
		await logoutButton.trigger('click')

		expect(mockAuthStore.logout).toHaveBeenCalled()
		expect(mockPush).toHaveBeenCalledWith('/login')
	})

	it('должен обработать выход из мобильного меню', async () => {
		// Открываем мобильное меню
		const mobileToggle = wrapper.find('.mobile-menu-toggle')
		await mobileToggle.trigger('click')

		// Кликаем на выход
		const mobileLogout = wrapper.find('.mobile-logout')
		await mobileLogout.trigger('click')

		expect(mockAuthStore.logout).toHaveBeenCalled()
		expect(mockPush).toHaveBeenCalledWith('/login')
	})

	it('должен правильно генерировать инициалы пользователя', () => {
		expect(wrapper.vm.getUserInitials()).toBe('ТП')
	})

	it('должен правильно генерировать инициалы для пользователя без имени', () => {
		mockAuthStore.user = {
			id: 'user-id',
			email: 'test@example.com',
			firstName: '',
			lastName: '',
		}

		wrapper = mount(Navbar, {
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

		expect(wrapper.vm.getUserInitials()).toBe('T')
	})

	it('должен правильно генерировать инициалы для пользователя без данных', () => {
		mockAuthStore.user = {
			id: 'user-id',
			email: 'test@example.com',
			firstName: '',
			lastName: '',
		}

		wrapper = mount(Navbar, {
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

		expect(wrapper.vm.getUserInitials()).toBe('П')
	})

	it('должен правильно отображать имя пользователя', () => {
		expect(wrapper.vm.getUserDisplayName()).toBe('Тест Пользователь')
	})

	it('должен отображать email если нет имени', () => {
		mockAuthStore.user = {
			id: 'user-id',
			email: 'test@example.com',
			firstName: '',
			lastName: '',
		}

		wrapper = mount(Navbar, {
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

		expect(wrapper.vm.getUserDisplayName()).toBe('test@example.com')
	})

	it('должен закрыть пользовательское меню при клике на ссылку профиля', async () => {
		// Открываем меню
		const userInfo = wrapper.find('.user-info')
		await userInfo.trigger('click')
		expect(wrapper.find('.user-dropdown').exists()).toBe(true)

		// Кликаем на профиль
		const profileLink = wrapper.find('.dropdown-item')
		await profileLink.trigger('click')

		expect(wrapper.find('.user-dropdown').exists()).toBe(false)
	})

	it('должен закрыть мобильное меню при клике на ссылку', async () => {
		// Открываем мобильное меню
		const mobileToggle = wrapper.find('.mobile-menu-toggle')
		await mobileToggle.trigger('click')
		expect(wrapper.find('.mobile-menu').exists()).toBe(true)

		// Кликаем на ссылку
		const mobileLink = wrapper.find('.mobile-nav-link')
		await mobileLink.trigger('click')

		expect(wrapper.find('.mobile-menu').exists()).toBe(false)
	})

	it('должен закрыть пользовательское меню при открытии мобильного', async () => {
		// Открываем пользовательское меню
		const userInfo = wrapper.find('.user-info')
		await userInfo.trigger('click')
		expect(wrapper.find('.user-dropdown').exists()).toBe(true)

		// Открываем мобильное меню
		const mobileToggle = wrapper.find('.mobile-menu-toggle')
		await mobileToggle.trigger('click')

		expect(wrapper.find('.user-dropdown').exists()).toBe(false)
		expect(wrapper.find('.mobile-menu').exists()).toBe(true)
	})

	it('должен закрыть мобильное меню при открытии пользовательского', async () => {
		// Открываем мобильное меню
		const mobileToggle = wrapper.find('.mobile-menu-toggle')
		await mobileToggle.trigger('click')
		expect(wrapper.find('.mobile-menu').exists()).toBe(true)

		// Открываем пользовательское меню
		const userInfo = wrapper.find('.user-info')
		await userInfo.trigger('click')

		expect(wrapper.find('.mobile-menu').exists()).toBe(false)
		expect(wrapper.find('.user-dropdown').exists()).toBe(true)
	})
})

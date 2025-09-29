import Dashboard from '@/pages/Dashboard.vue'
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

// Мокаем stores
const mockAnalyticsStore = {
	analytics: {
		ordersCount: 15,
		totalAmount: 75000,
		bigOrdersCount: 3,
		uniqueCustomers: 8,
	},
	loadWeeklyAnalytics: vi.fn(),
}

const mockOrderStore = {
	recentOrders: [
		{
			id: 'order-1',
			totalAmount: 5000,
			createdAt: '2023-01-01T00:00:00Z',
		},
		{
			id: 'order-2',
			totalAmount: 15000,
			createdAt: '2023-01-02T00:00:00Z',
		},
	],
	initializeOrders: vi.fn(),
	loadRecentOrders: vi.fn(),
}

vi.mock('@/stores/analyticsStore', () => ({
	useAnalyticsStore: () => mockAnalyticsStore,
}))

vi.mock('@/stores/orderStore', () => ({
	useOrderStore: () => mockOrderStore,
}))

describe('Dashboard.vue', () => {
	let wrapper: any

	beforeEach(() => {
		setActivePinia(createPinia())
		vi.clearAllMocks()

		wrapper = mount(Dashboard, {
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

	it('должен отрендерить заголовок страницы', () => {
		expect(wrapper.find('h1').text()).toBe('🏠 Панель управления')
		expect(wrapper.find('.subtitle').text()).toBe('Обзор системы управления заказами')
	})

	it('должен показать состояние загрузки', async () => {
		wrapper.vm.loading = true
		await wrapper.vm.$nextTick()

		expect(wrapper.find('.loading-state').exists()).toBe(true)
		expect(wrapper.text()).toContain('Загрузка данных...')
	})

	it('должен отрендерить карточки с метриками', () => {
		const statCards = wrapper.findAll('.stat-card')
		expect(statCards).toHaveLength(4)

		expect(statCards[0].find('h3').text()).toBe('Всего заказов')
		expect(statCards[0].find('.stat-number').text()).toBe('15')

		expect(statCards[1].find('h3').text()).toBe('Общая выручка')
		expect(statCards[1].find('.stat-number').text()).toBe('75 000 ₽')

		expect(statCards[2].find('h3').text()).toBe('Крупные заказы')
		expect(statCards[2].find('.stat-number').text()).toBe('3')

		expect(statCards[3].find('h3').text()).toBe('Уникальные клиенты')
		expect(statCards[3].find('.stat-number').text()).toBe('8')
	})

	it('должен отрендерить кнопки быстрых действий', () => {
		const actionButtons = wrapper.findAll('.btn')
		expect(actionButtons).toHaveLength(3)

		expect(actionButtons[0].text()).toContain('Создать заказ')
		expect(actionButtons[1].text()).toContain('Все заказы')
		expect(actionButtons[2].text()).toContain('Аналитика')
	})

	it('должен отрендерить секцию последних заказов', () => {
		expect(wrapper.find('.recent-orders-section').exists()).toBe(true)
		expect(wrapper.find('h3').text()).toBe('📋 Последние заказы')
	})

	it('должен показать состояние загрузки последних заказов', async () => {
		wrapper.vm.recentOrdersLoading = true
		await wrapper.vm.$nextTick()

		expect(wrapper.find('.loading-state-small').exists()).toBe(true)
		expect(wrapper.text()).toContain('Загрузка заказов...')
	})

	it('должен отрендерить список последних заказов', () => {
		const orderItems = wrapper.findAll('.order-item')
		expect(orderItems).toHaveLength(2)

		// Проверяем первую строку
		const firstOrder = orderItems[0]
		expect(firstOrder.find('.order-id').text()).toBe('Заказ #order-1')
		expect(firstOrder.find('.order-amount').text()).toBe('5 000 ₽')
	})

	it('должен показать пустое состояние для заказов', async () => {
		mockOrderStore.recentOrders = []

		wrapper = mount(Dashboard, {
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

		await wrapper.vm.$nextTick()

		expect(wrapper.find('.empty-state').exists()).toBe(true)
		expect(wrapper.text()).toContain('Нет заказов для отображения')
	})

	it('должен загрузить данные при монтировании', () => {
		expect(mockOrderStore.initializeOrders).toHaveBeenCalled()
		expect(mockAnalyticsStore.loadWeeklyAnalytics).toHaveBeenCalled()
		expect(mockOrderStore.loadRecentOrders).toHaveBeenCalled()
	})

	it('должен правильно форматировать цены', () => {
		expect(wrapper.vm.formatPrice(75000)).toBe('75 000 ₽')
		expect(wrapper.vm.formatPrice(1234)).toBe('1 234 ₽')
		expect(wrapper.vm.formatPrice(0)).toBe('0 ₽')
	})

	it('должен правильно форматировать даты', () => {
		const formattedDate = wrapper.vm.formatDate('2023-01-01T00:00:00Z')
		expect(formattedDate).toContain('1 янв.')
		expect(formattedDate).toContain('00:00')
	})

	it('должен обработать ошибку загрузки данных дашборда', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		mockAnalyticsStore.loadWeeklyAnalytics.mockRejectedValue(new Error('Ошибка загрузки'))

		await wrapper.vm.loadDashboardData()

		expect(consoleErrorSpy).toHaveBeenCalledWith('Ошибка загрузки данных дашборда:', expect.any(Error))

		consoleErrorSpy.mockRestore()
	})

	it('должен обработать ошибку загрузки последних заказов', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		mockOrderStore.loadRecentOrders.mockRejectedValue(new Error('Ошибка загрузки'))

		await wrapper.vm.loadRecentOrders()

		expect(consoleErrorSpy).toHaveBeenCalledWith('Ошибка загрузки последних заказов:', expect.any(Error))

		consoleErrorSpy.mockRestore()
	})

	it('должен правильно вычислять последние заказы', () => {
		expect(wrapper.vm.recentOrders).toEqual(mockOrderStore.recentOrders)
	})

	it('должен правильно вычислять аналитику', () => {
		expect(wrapper.vm.analytics).toEqual(mockAnalyticsStore.analytics)
	})

	it('должен установить loading в false после загрузки', async () => {
		await wrapper.vm.loadDashboardData()

		expect(wrapper.vm.loading).toBe(false)
	})

	it('должен установить recentOrdersLoading в false после загрузки', async () => {
		await wrapper.vm.loadRecentOrders()

		expect(wrapper.vm.recentOrdersLoading).toBe(false)
	})
})

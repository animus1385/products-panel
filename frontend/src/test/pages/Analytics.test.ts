import Analytics from '@/pages/Analytics.vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем analyticsStore
const mockAnalyticsStore = {
	loading: false,
	analytics: {
		ordersCount: 25,
		totalAmount: 150000,
		bigOrdersCount: 5,
		uniqueCustomers: 15,
	},
	orders: [
		{
			id: 'order-1',
			customer: {
				firstName: 'Иван',
				lastName: 'Иванов',
				email: 'ivan@example.com',
			},
			totalAmount: 5000,
			isBigOrder: false,
			createdAt: '2023-01-01T00:00:00Z',
		},
		{
			id: 'order-2',
			customer: {
				firstName: 'Петр',
				lastName: 'Петров',
				email: 'petr@example.com',
			},
			totalAmount: 15000,
			isBigOrder: true,
			createdAt: '2023-01-02T00:00:00Z',
		},
	],
	loadWeeklyAnalytics: vi.fn(),
	loadMonthlyAnalytics: vi.fn(),
	loadOrdersByDateRange: vi.fn(),
	exportToExcel: vi.fn(),
}

vi.mock('@/stores/analyticsStore', () => ({
	useAnalyticsStore: () => mockAnalyticsStore,
}))

// AnalyticsChart удален

vi.mock('@/components/TopProductsTable', () => ({
	default: {
		name: 'TopProductsTable',
		template: '<div class="top-products-table">Top Products Component</div>',
	},
}))

describe('Analytics.vue', () => {
	let wrapper: any

	beforeEach(() => {
		setActivePinia(createPinia())
		vi.clearAllMocks()

		wrapper = mount(Analytics, {
			global: {
				plugins: [createPinia()],
			},
		})
	})

	it('должен отрендерить заголовок страницы', () => {
		expect(wrapper.find('h1').text()).toBe('📊 Аналитика и отчеты')
		expect(wrapper.find('.subtitle').text()).toBe('Детальная аналитика продаж и выгрузка данных')
	})

	it('должен отрендерить фильтры и контролы', () => {
		expect(wrapper.find('.period-select').exists()).toBe(true)
		expect(wrapper.find('.date-input').exists()).toBe(true)
		expect(wrapper.find('.btn-export-all').exists()).toBe(true)
		expect(wrapper.find('.btn-refresh').exists()).toBe(true)
	})

	it('должен показать состояние загрузки', async () => {
		wrapper.vm.loading = true
		await wrapper.vm.$nextTick()

		expect(wrapper.find('.loading-state').exists()).toBe(true)
		expect(wrapper.text()).toContain('Загрузка аналитики...')
	})

	it('должен отрендерить карточки с метриками', () => {
		const statCards = wrapper.findAll('.stat-card')
		expect(statCards).toHaveLength(4)

		expect(statCards[0].find('h3').text()).toBe('Всего заказов')
		expect(statCards[0].find('.stat-number').text()).toBe('25')

		expect(statCards[1].find('h3').text()).toBe('Общая выручка')
		expect(statCards[1].find('.stat-number').text()).toBe('150 000 ₽')

		expect(statCards[2].find('h3').text()).toBe('Крупные заказы')
		expect(statCards[2].find('.stat-number').text()).toBe('5')

		expect(statCards[3].find('h3').text()).toBe('Уникальные клиенты')
		expect(statCards[3].find('.stat-number').text()).toBe('15')
	})

	it('должен отрендерить компоненты графиков', () => {
		expect(wrapper.findComponent({ name: 'TopProductsTable' }).exists()).toBe(true)
		expect(wrapper.find('.analytics-page__chart-placeholder').exists()).toBe(true)
	})

	it('должен отрендерить таблицу заказов', () => {
		const table = wrapper.find('.orders-table')
		expect(table.exists()).toBe(true)

		const rows = wrapper.findAll('tbody tr')
		expect(rows).toHaveLength(2)

		// Проверяем первую строку
		const firstRow = rows[0]
		expect(firstRow.find('.order-id').text()).toBe('#order-1')
		expect(firstRow.find('.order-amount').text()).toBe('5 000 ₽')
	})

	it('должен показать пустое состояние для заказов', async () => {
		mockAnalyticsStore.orders = []

		wrapper = mount(Analytics, {
			global: {
				plugins: [createPinia()],
			},
		})

		await wrapper.vm.$nextTick()

		expect(wrapper.find('.empty-state').exists()).toBe(true)
		expect(wrapper.text()).toContain('Нет данных для отображения')
	})

	it('должен загрузить данные при монтировании', () => {
		expect(mockAnalyticsStore.loadWeeklyAnalytics).toHaveBeenCalled()
	})

	it('должен обновить период при изменении селектора', async () => {
		const periodSelect = wrapper.find('.period-select')
		await periodSelect.setValue('month')

		expect(mockAnalyticsStore.loadMonthlyAnalytics).toHaveBeenCalled()
	})

	it('должен загрузить данные по диапазону дат', async () => {
		wrapper.vm.startDate = '2023-01-01'
		wrapper.vm.endDate = '2023-01-31'

		await wrapper.vm.onDateChange()

		expect(mockAnalyticsStore.loadOrdersByDateRange).toHaveBeenCalledWith('2023-01-01', '2023-01-31')
	})

	it('должен сбросить даты при смене периода', async () => {
		wrapper.vm.startDate = '2023-01-01'
		wrapper.vm.endDate = '2023-01-31'

		const periodSelect = wrapper.find('.period-select')
		await periodSelect.setValue('month')

		expect(wrapper.vm.startDate).toBe('')
		expect(wrapper.vm.endDate).toBe('')
	})

	it('должен экспортировать все данные', async () => {
		const exportButton = wrapper.find('.btn-export-all')
		await exportButton.trigger('click')

		expect(mockAnalyticsStore.exportToExcel).toHaveBeenCalledWith(
			expect.arrayContaining([
				expect.objectContaining({
					analytics: mockAnalyticsStore.analytics,
					orders: mockAnalyticsStore.orders,
					period: 'week',
				}),
			]),
			'full_analytics',
		)
	})

	it('должен экспортировать данные заказов', async () => {
		const exportButton = wrapper.find('.btn-export')
		await exportButton.trigger('click')

		expect(mockAnalyticsStore.exportToExcel).toHaveBeenCalledWith(
			expect.arrayContaining([
				expect.objectContaining({
					ID: 'order-1',
					Дата: '01.01.2023',
					Клиент: 'Иван Иванов',
					Сумма: 5000,
					Статус: 'Обычный',
				}),
			]),
			'orders_report',
		)
	})

	it('должен обновить данные при нажатии кнопки обновления', async () => {
		const refreshButton = wrapper.find('.btn-refresh')
		await refreshButton.trigger('click')

		expect(mockAnalyticsStore.loadWeeklyAnalytics).toHaveBeenCalled()
	})

	it('должен правильно форматировать цены', () => {
		expect(wrapper.vm.formatPrice(150000)).toBe('150 000 ₽')
		expect(wrapper.vm.formatPrice(1234)).toBe('1 234 ₽')
		expect(wrapper.vm.formatPrice(0)).toBe('0 ₽')
	})

	it('должен правильно форматировать даты', () => {
		expect(wrapper.vm.formatDate('2023-01-01T00:00:00Z')).toBe('01.01.2023')
	})

	it('должен правильно определять метки периодов', () => {
		expect(wrapper.vm.getPeriodLabel('week')).toBe('неделю')
		expect(wrapper.vm.getPeriodLabel('month')).toBe('месяц')
		expect(wrapper.vm.getPeriodLabel('quarter')).toBe('квартал')
		expect(wrapper.vm.getPeriodLabel('year')).toBe('год')
	})

	it('должен обработать ошибку загрузки аналитики', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		mockAnalyticsStore.loadWeeklyAnalytics.mockRejectedValue(new Error('Ошибка загрузки'))

		await wrapper.vm.loadAnalytics()

		expect(consoleErrorSpy).toHaveBeenCalledWith('Ошибка загрузки аналитики:', expect.any(Error))

		consoleErrorSpy.mockRestore()
	})

	it('должен обработать ошибку экспорта всех данных', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		mockAnalyticsStore.exportToExcel.mockRejectedValue(new Error('Ошибка экспорта'))

		await wrapper.vm.exportAllData()

		expect(consoleErrorSpy).toHaveBeenCalledWith('Ошибка экспорта всех данных:', expect.any(Error))

		consoleErrorSpy.mockRestore()
	})

	it('должен обработать ошибку экспорта заказов', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		mockAnalyticsStore.exportToExcel.mockRejectedValue(new Error('Ошибка экспорта'))

		await wrapper.vm.exportOrdersData()

		expect(consoleErrorSpy).toHaveBeenCalledWith('Ошибка экспорта заказов:', expect.any(Error))

		consoleErrorSpy.mockRestore()
	})

	it('должен обновить период графика', async () => {
		await wrapper.vm.onChartPeriodChange('month')

		expect(wrapper.vm.selectedPeriod).toBe('month')
		expect(mockAnalyticsStore.loadMonthlyAnalytics).toHaveBeenCalled()
	})

	it('должен отключить кнопки во время загрузки', async () => {
		wrapper.vm.loading = true
		await wrapper.vm.$nextTick()

		expect(wrapper.find('.btn-export-all').attributes('disabled')).toBeDefined()
		expect(wrapper.find('.btn-refresh').attributes('disabled')).toBeDefined()
	})
})

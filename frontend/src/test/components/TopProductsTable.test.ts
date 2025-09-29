import TopProductsTable from '@/components/TopProductsTable/TopProductsTable.vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем analyticsStore
const mockAnalyticsStore = {
	loading: false,
	topProducts: [
		{
			productId: 'product-1',
			productName: 'Товар 1',
			productCategory: 'Категория 1',
			totalQuantity: 100,
			totalRevenue: 10000,
		},
		{
			productId: 'product-2',
			productName: 'Товар 2',
			productCategory: 'Категория 2',
			totalQuantity: 50,
			totalRevenue: 5000,
		},
	],
	loadTopProducts: vi.fn(),
	exportToExcel: vi.fn(),
}

vi.mock('@/stores/analyticsStore', () => ({
	useAnalyticsStore: () => mockAnalyticsStore,
}))

describe('TopProductsTable.vue', () => {
	let wrapper: any

	beforeEach(() => {
		setActivePinia(createPinia())
		vi.clearAllMocks()

		wrapper = mount(TopProductsTable, {
			global: {
				plugins: [createPinia()],
			},
		})
	})

	it('должен отрендерить заголовок таблицы', () => {
		expect(wrapper.find('.top-products__title').text()).toBe('Топ товары')
	})

	it('должен отрендерить селектор лимита', () => {
		const limitSelect = wrapper.find('.top-products__limit-select')
		expect(limitSelect.exists()).toBe(true)
		expect(limitSelect.element.value).toBe('5')
	})

	it('должен отрендерить кнопку экспорта', () => {
		const exportButton = wrapper.find('.top-products__btn-export')
		expect(exportButton.exists()).toBe(true)
		expect(exportButton.text()).toContain('Экспорт в Excel')
	})

	it('должен отрендерить таблицу с данными', () => {
		const table = wrapper.find('.top-products-table')
		expect(table.exists()).toBe(true)

		const rows = wrapper.findAll('.product-row')
		expect(rows).toHaveLength(2)

		// Проверяем первую строку
		const firstRow = rows[0]
		expect(firstRow.find('.product-name').text()).toBe('Товар 1')
		expect(firstRow.find('.category-badge').text()).toBe('Категория 1')
		expect(firstRow.find('.quantity-value').text()).toBe('100')
	})

	it('должен показать состояние загрузки', async () => {
		mockAnalyticsStore.loading = true
		await wrapper.vm.$nextTick()

		expect(wrapper.find('.loading-state').exists()).toBe(true)
		expect(wrapper.find('.loading-spinner').exists()).toBe(true)
		expect(wrapper.text()).toContain('Загрузка данных...')
	})

	it('должен показать пустое состояние', async () => {
		mockAnalyticsStore.topProducts = []
		mockAnalyticsStore.loading = false

		wrapper = mount(TopProductsTable, {
			global: {
				plugins: [createPinia()],
			},
		})

		await wrapper.vm.$nextTick()

		expect(wrapper.find('.empty-state').exists()).toBe(true)
		expect(wrapper.text()).toContain('Нет данных о товарах')
	})

	it('должен загрузить данные при монтировании', () => {
		expect(mockAnalyticsStore.loadTopProducts).toHaveBeenCalledWith(10)
	})

	it('должен загрузить данные при изменении лимита', async () => {
		const limitSelect = wrapper.find('.limit-select')
		await limitSelect.setValue('5')

		expect(mockAnalyticsStore.loadTopProducts).toHaveBeenCalledWith(5)
	})

	it('должен правильно отображать ранги товаров', () => {
		const rankBadges = wrapper.findAll('.rank-badge')

		expect(rankBadges[0].text()).toBe('1')
		expect(rankBadges[0].classes()).toContain('gold')

		expect(rankBadges[1].text()).toBe('2')
		expect(rankBadges[1].classes()).toContain('silver')
	})

	it('должен правильно форматировать цены', () => {
		const revenueValues = wrapper.findAll('.revenue-value')
		expect(revenueValues[0].text()).toBe('10 000 ₽')
		expect(revenueValues[1].text()).toBe('5 000 ₽')
	})

	it('должен правильно рассчитывать среднюю цену', () => {
		const priceValues = wrapper.findAll('.price-value')
		expect(priceValues[0].text()).toBe('100 ₽') // 10000 / 100
		expect(priceValues[1].text()).toBe('100 ₽') // 5000 / 50
	})

	it('должен экспортировать данные в Excel', async () => {
		const exportButton = wrapper.find('.btn-export')
		await exportButton.trigger('click')

		expect(mockAnalyticsStore.exportToExcel).toHaveBeenCalledWith(
			expect.arrayContaining([
				expect.objectContaining({
					Ранг: 1,
					Товар: 'Товар 1',
					Категория: 'Категория 1',
					'Количество продаж': 100,
					'Общая выручка': 10000,
					'Средняя цена': 100,
				}),
			]),
			'top_products',
		)
	})

	it('должен отключить кнопку экспорта во время загрузки', async () => {
		mockAnalyticsStore.loading = true
		await wrapper.vm.$nextTick()

		const exportButton = wrapper.find('.btn-export')
		expect(exportButton.attributes('disabled')).toBeDefined()
	})

	it('должен обработать ошибку загрузки данных', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		mockAnalyticsStore.loadTopProducts.mockRejectedValue(new Error('Ошибка загрузки'))

		await wrapper.vm.loadTopProducts()

		expect(consoleErrorSpy).toHaveBeenCalledWith('Ошибка загрузки топ товаров:', expect.any(Error))

		consoleErrorSpy.mockRestore()
	})

	it('должен обработать ошибку экспорта', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		mockAnalyticsStore.exportToExcel.mockRejectedValue(new Error('Ошибка экспорта'))

		await wrapper.vm.exportToExcel()

		expect(consoleErrorSpy).toHaveBeenCalledWith('Ошибка экспорта топ товаров:', expect.any(Error))

		consoleErrorSpy.mockRestore()
	})

	it('должен правильно определять класс ранга', () => {
		expect(wrapper.vm.getRankClass(1)).toBe('gold')
		expect(wrapper.vm.getRankClass(2)).toBe('silver')
		expect(wrapper.vm.getRankClass(3)).toBe('bronze')
		expect(wrapper.vm.getRankClass(4)).toBe('default')
	})

	it('должен отображать товары без категории', async () => {
		mockAnalyticsStore.topProducts = [
			{
				productId: 'product-1',
				productName: 'Товар без категории',
				productCategory: null,
				totalQuantity: 10,
				totalRevenue: 1000,
			},
		]

		wrapper = mount(TopProductsTable, {
			global: {
				plugins: [createPinia()],
			},
		})

		await wrapper.vm.$nextTick()

		const categoryBadge = wrapper.find('.category-badge')
		expect(categoryBadge.text()).toBe('Без категории')
	})

	it('должен правильно форматировать цены с дробными частями', () => {
		expect(wrapper.vm.formatPrice(1234.56)).toBe('1 235 ₽')
		expect(wrapper.vm.formatPrice(1000)).toBe('1 000 ₽')
		expect(wrapper.vm.formatPrice(0)).toBe('0 ₽')
	})
})

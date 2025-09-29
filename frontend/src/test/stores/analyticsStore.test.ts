import { analyticsService } from '@/services/analyticsService'
import { useAnalyticsStore } from '@/stores/analyticsStore'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем analyticsService
vi.mock('@/services/analyticsService', () => ({
	analyticsService: {
		getWeeklyAnalytics: vi.fn(),
		getMonthlyAnalytics: vi.fn(),
		getOrdersByDateRange: vi.fn(),
		getTopProducts: vi.fn(),
		getRevenueByPeriod: vi.fn(),
		exportToExcel: vi.fn(),
	},
}))

describe('AnalyticsStore', () => {
	let analyticsStore: any

	beforeEach(() => {
		setActivePinia(createPinia())
		analyticsStore = useAnalyticsStore()
		vi.clearAllMocks()
	})

	describe('initial state', () => {
		it('должен иметь начальное состояние', () => {
			expect(analyticsStore.analytics).toEqual({
				ordersCount: 0,
				totalAmount: 0,
				bigOrdersCount: 0,
				uniqueCustomers: 0,
			})
			expect(analyticsStore.orders).toEqual([])
			expect(analyticsStore.topProducts).toEqual([])
			expect(analyticsStore.revenueData).toEqual([])
			expect(analyticsStore.loading).toBe(false)
			expect(analyticsStore.error).toBeNull()
		})
	})

	describe('computed properties', () => {
		it('должен правильно вычислять средний чек', () => {
			analyticsStore.analytics = {
				ordersCount: 10,
				totalAmount: 50000,
				bigOrdersCount: 2,
				uniqueCustomers: 5,
			}

			expect(analyticsStore.averageOrderValue).toBe(5000)
		})

		it('должен возвращать 0 для среднего чека при отсутствии заказов', () => {
			analyticsStore.analytics = {
				ordersCount: 0,
				totalAmount: 0,
				bigOrdersCount: 0,
				uniqueCustomers: 0,
			}

			expect(analyticsStore.averageOrderValue).toBe(0)
		})

		it('должен правильно вычислять процент крупных заказов', () => {
			analyticsStore.analytics = {
				ordersCount: 10,
				totalAmount: 50000,
				bigOrdersCount: 3,
				uniqueCustomers: 5,
			}

			expect(analyticsStore.bigOrderRate).toBe(30)
		})

		it('должен правильно вычислять заказы на клиента', () => {
			analyticsStore.analytics = {
				ordersCount: 15,
				totalAmount: 50000,
				bigOrdersCount: 3,
				uniqueCustomers: 5,
			}

			expect(analyticsStore.ordersPerCustomer).toBe(3)
		})

		it('должен правильно вычислять коэффициент конверсии', () => {
			analyticsStore.analytics = {
				ordersCount: 10,
				totalAmount: 50000,
				bigOrdersCount: 2,
				uniqueCustomers: 5,
			}

			expect(analyticsStore.conversionRate).toBe(20)
		})
	})

	describe('insights', () => {
		it('должен генерировать инсайты для крупных заказов', () => {
			analyticsStore.analytics = {
				ordersCount: 10,
				totalAmount: 50000,
				bigOrdersCount: 3,
				uniqueCustomers: 5,
			}

			const insights = analyticsStore.insights
			expect(insights).toHaveLength(1)
			expect(insights[0].id).toBe('big-orders')
			expect(insights[0].title).toBe('Высокий уровень крупных заказов')
		})

		it('должен генерировать инсайты для высокого среднего чека', () => {
			analyticsStore.analytics = {
				ordersCount: 10,
				totalAmount: 60000,
				bigOrdersCount: 0,
				uniqueCustomers: 5,
			}

			const insights = analyticsStore.insights
			expect(insights).toHaveLength(1)
			expect(insights[0].id).toBe('high-aov')
			expect(insights[0].title).toBe('Премиальная клиентская база')
		})

		it('должен генерировать инсайты для повторных клиентов', () => {
			analyticsStore.analytics = {
				ordersCount: 15,
				totalAmount: 50000,
				bigOrdersCount: 0,
				uniqueCustomers: 5,
			}

			const insights = analyticsStore.insights
			expect(insights).toHaveLength(1)
			expect(insights[0].id).toBe('repeat-customers')
			expect(insights[0].title).toBe('Высокая лояльность клиентов')
		})

		it('должен генерировать инсайт для отсутствия заказов', () => {
			analyticsStore.analytics = {
				ordersCount: 0,
				totalAmount: 0,
				bigOrdersCount: 0,
				uniqueCustomers: 0,
			}

			const insights = analyticsStore.insights
			expect(insights).toHaveLength(1)
			expect(insights[0].id).toBe('no-orders')
			expect(insights[0].title).toBe('Начните работу')
		})
	})

	describe('loadWeeklyAnalytics', () => {
		it('должен успешно загрузить недельную аналитику', async () => {
			const mockAnalytics = {
				ordersCount: 25,
				totalAmount: 150000,
				bigOrdersCount: 5,
				uniqueCustomers: 15,
			}

			analyticsService.getWeeklyAnalytics.mockResolvedValue(mockAnalytics)

			await analyticsStore.loadWeeklyAnalytics()

			expect(analyticsStore.analytics).toEqual(mockAnalytics)
			expect(analyticsStore.loading).toBe(false)
			expect(analyticsStore.error).toBeNull()
		})

		it('должен обработать ошибку загрузки недельной аналитики', async () => {
			const mockError = new Error('Network Error')
			analyticsService.getWeeklyAnalytics.mockRejectedValue(mockError)

			await analyticsStore.loadWeeklyAnalytics()

			expect(analyticsStore.error).toBe('Network Error')
			expect(analyticsStore.loading).toBe(false)
		})
	})

	describe('loadMonthlyAnalytics', () => {
		it('должен успешно загрузить месячную аналитику', async () => {
			const mockAnalytics = {
				ordersCount: 100,
				totalAmount: 500000,
				bigOrdersCount: 20,
				uniqueCustomers: 50,
			}

			analyticsService.getMonthlyAnalytics.mockResolvedValue(mockAnalytics)

			await analyticsStore.loadMonthlyAnalytics()

			expect(analyticsStore.analytics).toEqual(mockAnalytics)
			expect(analyticsStore.loading).toBe(false)
			expect(analyticsStore.error).toBeNull()
		})

		it('должен обработать ошибку загрузки месячной аналитики', async () => {
			const mockError = new Error('Server Error')
			analyticsService.getMonthlyAnalytics.mockRejectedValue(mockError)

			await analyticsStore.loadMonthlyAnalytics()

			expect(analyticsStore.error).toBe('Server Error')
			expect(analyticsStore.loading).toBe(false)
		})
	})

	describe('loadOrdersByDateRange', () => {
		it('должен успешно загрузить заказы по диапазону дат', async () => {
			const mockOrders = [
				{
					id: 'order-1',
					customerId: 'customer-1',
					totalAmount: '5000',
					isBigOrder: false,
					createdAt: '2023-01-01T00:00:00Z',
				},
				{
					id: 'order-2',
					customerId: 'customer-2',
					totalAmount: '15000',
					isBigOrder: true,
					createdAt: '2023-01-02T00:00:00Z',
				},
			]

			analyticsService.getOrdersByDateRange.mockResolvedValue(mockOrders)

			await analyticsStore.loadOrdersByDateRange('2023-01-01', '2023-01-31')

			expect(analyticsStore.orders).toEqual(mockOrders)
			expect(analyticsStore.analytics).toEqual({
				ordersCount: 2,
				totalAmount: 20000,
				bigOrdersCount: 1,
				uniqueCustomers: 2,
			})
			expect(analyticsStore.loading).toBe(false)
			expect(analyticsStore.error).toBeNull()
		})

		it('должен обработать ошибку загрузки заказов по датам', async () => {
			const mockError = new Error('Date Range Error')
			analyticsService.getOrdersByDateRange.mockRejectedValue(mockError)

			await analyticsStore.loadOrdersByDateRange('2023-01-01', '2023-01-31')

			expect(analyticsStore.error).toBe('Date Range Error')
			expect(analyticsStore.loading).toBe(false)
		})
	})

	describe('loadTopProducts', () => {
		it('должен успешно загрузить топ товары', async () => {
			const mockTopProducts = [
				{
					productId: 'product-1',
					productName: 'Товар 1',
					totalQuantity: 100,
					totalRevenue: 10000,
				},
			]

			analyticsService.getTopProducts.mockResolvedValue(mockTopProducts)

			await analyticsStore.loadTopProducts(10)

			expect(analyticsStore.topProducts).toEqual(mockTopProducts)
			expect(analyticsStore.loading).toBe(false)
			expect(analyticsStore.error).toBeNull()
		})

		it('должен обработать ошибку загрузки топ товаров', async () => {
			const mockError = new Error('Top Products Error')
			analyticsService.getTopProducts.mockRejectedValue(mockError)

			await analyticsStore.loadTopProducts(10)

			expect(analyticsStore.error).toBe('Top Products Error')
			expect(analyticsStore.loading).toBe(false)
		})
	})

	describe('loadRevenueByPeriod', () => {
		it('должен успешно загрузить данные о выручке', async () => {
			const mockRevenueData = [
				{
					date: '2023-01-01',
					revenue: 10000,
					orders: 5,
				},
			]

			analyticsService.getRevenueByPeriod.mockResolvedValue(mockRevenueData)

			await analyticsStore.loadRevenueByPeriod('week')

			expect(analyticsStore.revenueData).toEqual(mockRevenueData)
			expect(analyticsStore.loading).toBe(false)
			expect(analyticsStore.error).toBeNull()
		})

		it('должен предотвратить повторные вызовы во время загрузки', async () => {
			analyticsStore.loading = true

			await analyticsStore.loadRevenueByPeriod('week')

			expect(analyticsService.getRevenueByPeriod).not.toHaveBeenCalled()
		})

		it('должен обработать ошибку загрузки данных о выручке', async () => {
			const mockError = new Error('Revenue Error')
			analyticsService.getRevenueByPeriod.mockRejectedValue(mockError)

			await analyticsStore.loadRevenueByPeriod('month')

			expect(analyticsStore.error).toBe('Revenue Error')
			expect(analyticsStore.loading).toBe(false)
		})
	})

	describe('exportToExcel', () => {
		it('должен успешно экспортировать данные в Excel', async () => {
			const mockData = [{ name: 'Test', value: 100 }]
			const mockFilename = 'test'

			analyticsService.exportToExcel.mockResolvedValue(undefined)

			await analyticsStore.exportToExcel(mockData, mockFilename)

			expect(analyticsService.exportToExcel).toHaveBeenCalledWith(mockData, mockFilename)
			expect(analyticsStore.error).toBeNull()
		})

		it('должен обработать ошибку экспорта в Excel', async () => {
			const mockError = new Error('Export Error')
			analyticsService.exportToExcel.mockRejectedValue(mockError)

			await expect(analyticsStore.exportToExcel([], 'test')).rejects.toThrow('Export Error')
			expect(analyticsStore.error).toBe('Export Error')
		})
	})

	describe('formatPrice', () => {
		it('должен правильно форматировать цены', () => {
			expect(analyticsStore.formatPrice(150000)).toBe('150 000 ₽')
			expect(analyticsStore.formatPrice(1234.56)).toBe('1 235 ₽')
			expect(analyticsStore.formatPrice(0)).toBe('0 ₽')
		})
	})

	describe('refreshAnalytics', () => {
		it('должен обновить аналитику', async () => {
			const mockAnalytics = {
				ordersCount: 25,
				totalAmount: 150000,
				bigOrdersCount: 5,
				uniqueCustomers: 15,
			}

			analyticsService.getWeeklyAnalytics.mockResolvedValue(mockAnalytics)

			await analyticsStore.refreshAnalytics()

			expect(analyticsService.getWeeklyAnalytics).toHaveBeenCalled()
			expect(analyticsStore.analytics).toEqual(mockAnalytics)
		})
	})
})

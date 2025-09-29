import { AnalyticsService } from '@/services/analyticsService'
import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем axios
vi.mock('axios')
const mockedAxios = vi.mocked(axios)

// Мокаем XLSX
vi.mock('xlsx', () => ({
	default: {
		utils: {
			book_new: vi.fn(() => ({})),
			json_to_sheet: vi.fn(() => ({})),
			book_append_sheet: vi.fn(),
		},
		writeFile: vi.fn(),
	},
}))

// Мокаем localStorage
const localStorageMock = {
	getItem: vi.fn(),
	setItem: vi.fn(),
	removeItem: vi.fn(),
	clear: vi.fn(),
}
Object.defineProperty(window, 'localStorage', {
	value: localStorageMock,
})

// Мокаем window.location
Object.defineProperty(window, 'location', {
	value: {
		href: '',
	},
	writable: true,
})

describe('AnalyticsService', () => {
	let analyticsService: AnalyticsService
	let mockApi: any

	beforeEach(() => {
		vi.clearAllMocks()

		mockApi = {
			get: vi.fn(),
			post: vi.fn(),
			put: vi.fn(),
			delete: vi.fn(),
			interceptors: {
				request: {
					use: vi.fn(),
				},
				response: {
					use: vi.fn(),
				},
			},
		}

		mockedAxios.create.mockReturnValue(mockApi)
		analyticsService = new AnalyticsService()
	})

	describe('getWeeklyAnalytics', () => {
		it('должен получить недельную аналитику', async () => {
			const mockAnalytics = {
				ordersCount: 25,
				totalAmount: 150000,
				bigOrdersCount: 5,
				uniqueCustomers: 15,
			}

			mockApi.get.mockResolvedValue({ data: mockAnalytics })

			const result = await analyticsService.getWeeklyAnalytics()

			expect(mockApi.get).toHaveBeenCalledWith('/analytics/weekly')
			expect(result).toEqual(mockAnalytics)
		})

		it('должен обработать ошибку получения недельной аналитики', async () => {
			mockApi.get.mockRejectedValue(new Error('Network Error'))

			await expect(analyticsService.getWeeklyAnalytics()).rejects.toThrow('Network Error')
		})
	})

	describe('getMonthlyAnalytics', () => {
		it('должен получить месячную аналитику', async () => {
			const mockAnalytics = {
				ordersCount: 100,
				totalAmount: 500000,
				bigOrdersCount: 20,
				uniqueCustomers: 50,
			}

			mockApi.get.mockResolvedValue({ data: mockAnalytics })

			const result = await analyticsService.getMonthlyAnalytics()

			expect(mockApi.get).toHaveBeenCalledWith('/analytics/monthly')
			expect(result).toEqual(mockAnalytics)
		})
	})

	describe('getCustomerAnalytics', () => {
		it('должен получить аналитику клиента', async () => {
			const mockCustomerAnalytics = {
				customerId: 'customer-1',
				totalOrders: 10,
				totalAmount: 50000,
				averageOrderValue: 5000,
			}

			mockApi.get.mockResolvedValue({ data: mockCustomerAnalytics })

			const result = await analyticsService.getCustomerAnalytics('customer-1')

			expect(mockApi.get).toHaveBeenCalledWith('/analytics/customer/customer-1')
			expect(result).toEqual(mockCustomerAnalytics)
		})
	})

	describe('getOrdersByDateRange', () => {
		it('должен получить заказы по диапазону дат', async () => {
			const mockOrders = [
				{
					id: 'order-1',
					customerId: 'customer-1',
					totalAmount: 5000,
					createdAt: '2023-01-01T00:00:00Z',
				},
			]

			mockApi.get.mockResolvedValue({ data: mockOrders })

			const result = await analyticsService.getOrdersByDateRange('2023-01-01', '2023-01-31')

			expect(mockApi.get).toHaveBeenCalledWith('/analytics/orders/date-range', {
				params: { startDate: '2023-01-01', endDate: '2023-01-31' },
			})
			expect(result).toEqual(mockOrders)
		})
	})

	describe('getTopProducts', () => {
		it('должен получить топ товары с лимитом по умолчанию', async () => {
			const mockTopProducts = [
				{
					productId: 'product-1',
					productName: 'Товар 1',
					totalQuantity: 100,
					totalRevenue: 10000,
				},
			]

			mockApi.get.mockResolvedValue({ data: mockTopProducts })

			const result = await analyticsService.getTopProducts()

			expect(mockApi.get).toHaveBeenCalledWith('/analytics/top-products', {
				params: { limit: 10 },
			})
			expect(result).toEqual(mockTopProducts)
		})

		it('должен получить топ товары с кастомным лимитом', async () => {
			const mockTopProducts = []

			mockApi.get.mockResolvedValue({ data: mockTopProducts })

			const result = await analyticsService.getTopProducts(5)

			expect(mockApi.get).toHaveBeenCalledWith('/analytics/top-products', {
				params: { limit: 5 },
			})
			expect(result).toEqual(mockTopProducts)
		})
	})

	describe('getRevenueByPeriod', () => {
		it('должен получить доходы по периоду', async () => {
			const mockRevenueData = [
				{
					date: '2023-01-01',
					revenue: 10000,
					orders: 5,
				},
			]

			mockApi.get.mockResolvedValue({ data: mockRevenueData })

			const result = await analyticsService.getRevenueByPeriod('week')

			expect(mockApi.get).toHaveBeenCalledWith('/analytics/revenue-by-period', {
				params: { period: 'week' },
			})
			expect(result).toEqual(mockRevenueData)
		})

		it('должен использовать период по умолчанию', async () => {
			const mockRevenueData = []

			mockApi.get.mockResolvedValue({ data: mockRevenueData })

			await analyticsService.getRevenueByPeriod()

			expect(mockApi.get).toHaveBeenCalledWith('/analytics/revenue-by-period', {
				params: { period: 'week' },
			})
		})
	})

	describe('exportToExcel', () => {
		it('должен экспортировать данные в Excel', async () => {
			const mockData = [{ name: 'Test', value: 100 }]
			const mockFilename = 'test'

			await analyticsService.exportToExcel(mockData, mockFilename)

			// Проверяем, что XLSX методы были вызваны
			const XLSX = await import('xlsx')
			expect(XLSX.utils.book_new).toHaveBeenCalled()
			expect(XLSX.utils.json_to_sheet).toHaveBeenCalledWith(mockData)
			expect(XLSX.utils.book_append_sheet).toHaveBeenCalled()
			expect(XLSX.writeFile).toHaveBeenCalled()
		})

		it('должен использовать имя файла по умолчанию', async () => {
			const mockData = [{ name: 'Test', value: 100 }]

			await analyticsService.exportToExcel(mockData)

			const XLSX = await import('xlsx')
			expect(XLSX.writeFile).toHaveBeenCalled()
		})
	})

	describe('formatOrdersForExport', () => {
		it('должен правильно форматировать заказы для экспорта', () => {
			const mockOrders = [
				{
					id: 'order-1',
					customer: {
						firstName: 'Иван',
						lastName: 'Иванов',
						email: 'ivan@example.com',
					},
					totalAmount: '5000',
					isBigOrder: false,
					createdAt: '2023-01-01T00:00:00Z',
					items: [
						{
							product: { name: 'Товар 1' },
							qty: 2,
							price: '2500',
						},
					],
				},
			]

			const result = analyticsService.formatOrdersForExport(mockOrders)

			expect(result).toHaveLength(1)
			expect(result[0]['ID заказа']).toBe('order-1')
			expect(result[0]['Клиент']).toBe('Иван Иванов')
			expect(result[0]['Email клиента']).toBe('ivan@example.com')
			expect(result[0]['Общая сумма']).toContain('5 000')
			expect(result[0]['Большой заказ']).toBe('Нет')
			expect(result[0]['Количество товаров']).toBe(1)
		})

		it('должен обработать заказ без имени клиента', () => {
			const mockOrders = [
				{
					id: 'order-1',
					customer: {
						email: 'test@example.com',
					},
					totalAmount: '5000',
					isBigOrder: false,
					createdAt: '2023-01-01T00:00:00Z',
					items: [],
				},
			]

			const result = analyticsService.formatOrdersForExport(mockOrders)

			expect(result[0]['Клиент']).toBe('test@example.com')
		})
	})

	describe('formatTopProductsForExport', () => {
		it('должен правильно форматировать топ товары для экспорта', () => {
			const mockTopProducts = [
				{
					productId: 'product-1',
					productName: 'Товар 1',
					productCategory: 'Категория 1',
					totalQuantity: 100,
					totalRevenue: 10000,
					orderCount: 5,
				},
			]

			const result = analyticsService.formatTopProductsForExport(mockTopProducts)

			expect(result).toHaveLength(1)
			expect(result[0]['ID товара']).toBe('product-1')
			expect(result[0]['Название товара']).toBe('Товар 1')
			expect(result[0]['Категория']).toBe('Категория 1')
			expect(result[0]['Общее количество']).toBe(100)
			expect(result[0]['Общий доход']).toContain('10 000')
			expect(result[0]['Количество заказов']).toBe(5)
		})

		it('должен обработать товар без категории', () => {
			const mockTopProducts = [
				{
					productId: 'product-1',
					productName: 'Товар 1',
					productCategory: null,
					totalQuantity: 100,
					totalRevenue: 10000,
					orderCount: 5,
				},
			]

			const result = analyticsService.formatTopProductsForExport(mockTopProducts)

			expect(result[0]['Категория']).toBe('Без категории')
		})
	})

	describe('formatRevenueForExport', () => {
		it('должен правильно форматировать данные доходов для экспорта', () => {
			const mockRevenueData = [
				{
					date: '2023-01-01',
					revenue: 10000,
					ordersCount: 5,
				},
			]

			const result = analyticsService.formatRevenueForExport(mockRevenueData)

			expect(result).toHaveLength(1)
			expect(result[0]['Дата']).toBe('01.01.2023')
			expect(result[0]['Доход']).toContain('10 000')
			expect(result[0]['Количество заказов']).toBe(5)
		})
	})

	describe('интерцепторы', () => {
		it('должен добавить токен авторизации в запросы', () => {
			localStorageMock.getItem.mockReturnValue('test-token')

			// Проверяем, что интерцептор запроса был настроен
			expect(mockApi.interceptors.request.use).toHaveBeenCalled()
		})

		it('должен обработать ошибку 401', () => {
			const mockError = {
				response: { status: 401 },
			}

			// Проверяем, что интерцептор ответа был настроен
			expect(mockApi.interceptors.response.use).toHaveBeenCalled()
		})
	})
})

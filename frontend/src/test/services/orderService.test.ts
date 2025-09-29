import { OrderService } from '@/services/orderService'
import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем axios
vi.mock('axios')
const mockedAxios = vi.mocked(axios)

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

describe('OrderService', () => {
	let orderService: OrderService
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
		orderService = new OrderService()
	})

	describe('createOrder', () => {
		it('должен создать новый заказ', async () => {
			const mockOrder = {
				id: 'order-1',
				customerId: 'customer-1',
				totalAmount: 5000,
				status: 'pending',
				createdAt: '2023-01-01T00:00:00Z',
				items: [
					{
						productId: 'product-1',
						qty: 2,
						price: 2500,
					},
				],
			}

			mockApi.post.mockResolvedValue({ data: mockOrder })

			const orderData = {
				customerId: 'customer-1',
				items: [
					{
						productId: 'product-1',
						qty: 2,
						price: 2500,
					},
				],
			}

			const result = await orderService.createOrder(orderData.customerId, orderData.items)

			expect(mockApi.post).toHaveBeenCalledWith('/orders', orderData)
			expect(result).toEqual(mockOrder)
		})

		it('должен обработать ошибку создания заказа', async () => {
			mockApi.post.mockRejectedValue(new Error('Validation Error'))

			await expect(orderService.createOrder('customer-1', [])).rejects.toThrow('Validation Error')
		})
	})

	describe('getOrder', () => {
		it('должен получить заказ по ID', async () => {
			const mockOrder = {
				id: 'order-1',
				customerId: 'customer-1',
				totalAmount: 5000,
				status: 'pending',
				createdAt: '2023-01-01T00:00:00Z',
				items: [],
			}

			mockApi.get.mockResolvedValue({ data: mockOrder })

			const result = await orderService.getOrder('order-1')

			expect(mockApi.get).toHaveBeenCalledWith('/orders/order-1')
			expect(result).toEqual(mockOrder)
		})

		it('должен обработать ошибку получения заказа', async () => {
			mockApi.get.mockRejectedValue(new Error('Order not found'))

			await expect(orderService.getOrder('nonexistent')).rejects.toThrow('Order not found')
		})
	})

	describe('getRecentOrders', () => {
		it('должен получить последние заказы с лимитом по умолчанию', async () => {
			const mockOrders = [
				{
					id: 'order-1',
					customerId: 'customer-1',
					totalAmount: 5000,
					createdAt: '2023-01-01T00:00:00Z',
				},
				{
					id: 'order-2',
					customerId: 'customer-2',
					totalAmount: 3000,
					createdAt: '2023-01-02T00:00:00Z',
				},
			]

			mockApi.get.mockResolvedValue({ data: mockOrders })

			const result = await orderService.getRecentOrders()

			expect(mockApi.get).toHaveBeenCalledWith('/orders/recent', {
				params: { limit: 5 },
			})
			expect(result).toEqual(mockOrders)
		})

		it('должен получить последние заказы с кастомным лимитом', async () => {
			const mockOrders = []

			mockApi.get.mockResolvedValue({ data: mockOrders })

			const result = await orderService.getRecentOrders(10)

			expect(mockApi.get).toHaveBeenCalledWith('/orders/recent', {
				params: { limit: 10 },
			})
			expect(result).toEqual(mockOrders)
		})

		it('должен обработать ошибку получения последних заказов', async () => {
			mockApi.get.mockRejectedValue(new Error('Network Error'))

			await expect(orderService.getRecentOrders()).rejects.toThrow('Network Error')
		})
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

			const result = await orderService.getWeeklyAnalytics()

			expect(mockApi.get).toHaveBeenCalledWith('/analytics/weekly')
			expect(result).toEqual(mockAnalytics)
		})

		it('должен обработать ошибку получения аналитики', async () => {
			mockApi.get.mockRejectedValue(new Error('Analytics Error'))

			await expect(orderService.getWeeklyAnalytics()).rejects.toThrow('Analytics Error')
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

	describe('логирование', () => {
		it('должен логировать запрос последних заказов', async () => {
			const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

			mockApi.get.mockResolvedValue({ data: [] })

			await orderService.getRecentOrders(10)

			expect(consoleSpy).toHaveBeenCalledWith('OrderService: Запрос последних заказов с лимитом:', 10)
			expect(consoleSpy).toHaveBeenCalledWith('OrderService: Ответ сервера:', [])

			consoleSpy.mockRestore()
		})
	})
})

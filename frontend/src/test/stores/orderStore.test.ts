import { useOrderStore } from '@/stores/orderStore'
import axios from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем axios
vi.mock('axios')
const mockedAxios = vi.mocked(axios)

describe('OrderStore', () => {
	beforeEach(() => {
		setActivePinia(createPinia())
		vi.clearAllMocks()
		localStorage.clear()
	})

	describe('fetchOrders', () => {
		it('должен успешно получить список заказов', async () => {
			const orderStore = useOrderStore()
			const mockOrders = [
				{
					id: 'order-1',
					customerId: 'customer-1',
					totalAmount: 250,
					status: 'pending',
					createdAt: '2023-01-01T00:00:00Z',
					updatedAt: '2023-01-01T00:00:00Z',
				},
				{
					id: 'order-2',
					customerId: 'customer-2',
					totalAmount: 150,
					status: 'completed',
					createdAt: '2023-01-02T00:00:00Z',
					updatedAt: '2023-01-02T00:00:00Z',
				},
			]

			const mockResponse = {
				data: {
					orders: mockOrders,
					total: 2,
					page: 1,
					limit: 10,
				},
			}

			mockedAxios.get.mockResolvedValue(mockResponse)

			await orderStore.fetchOrders()

			expect(orderStore.orders).toEqual(mockOrders)
			expect(orderStore.total).toBe(2)
			expect(orderStore.page).toBe(1)
			expect(orderStore.limit).toBe(10)
			expect(orderStore.loading).toBe(false)
		})

		it('должен обработать ошибку получения заказов', async () => {
			const orderStore = useOrderStore()

			mockedAxios.get.mockRejectedValue(new Error('Network Error'))

			await expect(orderStore.fetchOrders()).rejects.toThrow('Network Error')
			expect(orderStore.loading).toBe(false)
		})

		it('должен передать параметры пагинации', async () => {
			const orderStore = useOrderStore()

			mockedAxios.get.mockResolvedValue({
				data: {
					orders: [],
					total: 0,
					page: 2,
					limit: 5,
				},
			})

			await orderStore.fetchOrders(2, 5)

			expect(mockedAxios.get).toHaveBeenCalledWith('/orders', {
				params: {
					page: 2,
					limit: 5,
				},
			})
		})
	})

	describe('createOrder', () => {
		it('должен успешно создать заказ', async () => {
			const orderStore = useOrderStore()
			const orderData = {
				customerId: 'customer-1',
				items: [
					{
						productId: 'product-1',
						quantity: 2,
						price: 100,
					},
				],
			}

			const mockOrder = {
				id: 'new-order-id',
				customerId: orderData.customerId,
				totalAmount: 200,
				status: 'pending',
				createdAt: '2023-01-01T00:00:00Z',
				updatedAt: '2023-01-01T00:00:00Z',
			}

			const mockResponse = {
				data: mockOrder,
			}

			mockedAxios.post.mockResolvedValue(mockResponse)

			const result = await orderStore.createOrder(orderData)

			expect(result).toEqual(mockOrder)
			expect(orderStore.orders).toContain(mockOrder)
		})

		it('должен обработать ошибку создания заказа', async () => {
			const orderStore = useOrderStore()
			const orderData = {
				customerId: 'customer-1',
				items: [],
			}

			const mockError = {
				response: {
					status: 400,
					data: {
						error: 'Заказ должен содержать хотя бы один товар',
					},
				},
			}

			mockedAxios.post.mockRejectedValue(mockError)

			await expect(orderStore.createOrder(orderData)).rejects.toThrow('Заказ должен содержать хотя бы один товар')
		})
	})

	describe('updateOrder', () => {
		it('должен успешно обновить заказ', async () => {
			const orderStore = useOrderStore()
			const orderId = 'order-1'
			const updateData = {
				status: 'completed',
			}

			const mockUpdatedOrder = {
				id: orderId,
				customerId: 'customer-1',
				totalAmount: 250,
				status: 'completed',
				updatedAt: '2023-01-01T00:00:00Z',
			}

			const mockResponse = {
				data: mockUpdatedOrder,
			}

			mockedAxios.put.mockResolvedValue(mockResponse)

			const result = await orderStore.updateOrder(orderId, updateData)

			expect(result).toEqual(mockUpdatedOrder)

			const orderIndex = orderStore.orders.findIndex(order => order.id === orderId)
			if (orderIndex !== -1) {
				expect(orderStore.orders[orderIndex]).toEqual(mockUpdatedOrder)
			}
		})

		it('должен обработать ошибку обновления заказа', async () => {
			const orderStore = useOrderStore()
			const orderId = 'nonexistent-order'
			const updateData = {
				status: 'completed',
			}

			mockedAxios.put.mockRejectedValue(new Error('Заказ не найден'))

			await expect(orderStore.updateOrder(orderId, updateData)).rejects.toThrow('Заказ не найден')
		})
	})

	describe('deleteOrder', () => {
		it('должен успешно удалить заказ', async () => {
			const orderStore = useOrderStore()
			const orderId = 'order-1'

			// Добавляем заказ в store
			const mockOrder = {
				id: orderId,
				customerId: 'customer-1',
				totalAmount: 250,
				status: 'pending',
			}
			orderStore.orders = [mockOrder]

			mockedAxios.delete.mockResolvedValue({ data: {} })

			await orderStore.deleteOrder(orderId)

			expect(orderStore.orders).not.toContain(mockOrder)
		})

		it('должен обработать ошибку удаления заказа', async () => {
			const orderStore = useOrderStore()
			const orderId = 'nonexistent-order'

			mockedAxios.delete.mockRejectedValue(new Error('Заказ не найден'))

			await expect(orderStore.deleteOrder(orderId)).rejects.toThrow('Заказ не найден')
		})
	})

	describe('getOrderById', () => {
		it('должен вернуть заказ по ID', async () => {
			const orderStore = useOrderStore()
			const orderId = 'order-1'

			const mockOrder = {
				id: orderId,
				customerId: 'customer-1',
				totalAmount: 250,
				status: 'pending',
			}

			const mockResponse = {
				data: mockOrder,
			}

			mockedAxios.get.mockResolvedValue(mockResponse)

			const result = await orderStore.getOrderById(orderId)

			expect(result).toEqual(mockOrder)
		})

		it('должен вернуть null если заказ не найден', async () => {
			const orderStore = useOrderStore()
			const orderId = 'nonexistent-order'

			mockedAxios.get.mockRejectedValue({
				response: {
					status: 404,
					data: {
						error: 'Заказ не найден',
					},
				},
			})

			const result = await orderStore.getOrderById(orderId)

			expect(result).toBeNull()
		})
	})

	describe('fetchRecentOrders', () => {
		it('должен успешно получить последние заказы', async () => {
			const orderStore = useOrderStore()
			const mockRecentOrders = [
				{
					id: 'order-1',
					customerId: 'customer-1',
					totalAmount: 250,
					status: 'pending',
					createdAt: '2023-01-01T00:00:00Z',
				},
			]

			const mockResponse = {
				data: mockRecentOrders,
			}

			mockedAxios.get.mockResolvedValue(mockResponse)

			const result = await orderStore.fetchRecentOrders()

			expect(result).toEqual(mockRecentOrders)
		})

		it('должен обработать ошибку получения последних заказов', async () => {
			const orderStore = useOrderStore()

			mockedAxios.get.mockRejectedValue(new Error('Network Error'))

			await expect(orderStore.fetchRecentOrders()).rejects.toThrow('Network Error')
		})
	})

	describe('clearOrders', () => {
		it('должен очистить список заказов', () => {
			const orderStore = useOrderStore()

			// Добавляем заказы
			orderStore.orders = [
				{
					id: 'order-1',
					customerId: 'customer-1',
					totalAmount: 250,
					status: 'pending',
				},
			]
			orderStore.total = 1

			orderStore.clearOrders()

			expect(orderStore.orders).toEqual([])
			expect(orderStore.total).toBe(0)
		})
	})

	describe('setLoading', () => {
		it('должен установить состояние загрузки', () => {
			const orderStore = useOrderStore()

			orderStore.setLoading(true)
			expect(orderStore.loading).toBe(true)

			orderStore.setLoading(false)
			expect(orderStore.loading).toBe(false)
		})
	})
})

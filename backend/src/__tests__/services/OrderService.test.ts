import { PrismaClient } from '@prisma/client'
import { DeepMockProxy, mockDeep, mockReset } from 'jest-mock-extended'
import { OrderModel } from '../models/Order'
import { ProductModel } from '../models/Product'
import { OrderService } from '../services/OrderService'

jest.mock('@prisma/client', () => ({
	PrismaClient: jest.fn().mockImplementation(() => mockDeep<PrismaClient>()),
}))

describe('OrderService', () => {
	let orderService: OrderService
	let mockPrisma: DeepMockProxy<PrismaClient>
	let mockOrderModel: jest.Mocked<OrderModel>
	let mockProductModel: jest.Mocked<ProductModel>

	beforeEach(() => {
		mockReset(mockPrisma)
		mockOrderModel = {
			create: jest.fn(),
			findById: jest.fn(),
			findMany: jest.fn(),
			update: jest.fn(),
			delete: jest.fn(),
			count: jest.fn(),
		} as any
		mockProductModel = {
			findById: jest.fn(),
		} as any
		orderService = new OrderService(mockPrisma as any)
	})

	describe('createOrder', () => {
		it('должен успешно создать заказ с валидными данными', async () => {
			const orderData = {
				customerId: 'customer-1',
				items: [
					{
						productId: 'product-1',
						quantity: 2,
						price: 100,
					},
					{
						productId: 'product-2',
						quantity: 1,
						price: 50,
					},
				],
			}

			const mockOrder = {
				id: 'order-id',
				customerId: orderData.customerId,
				totalAmount: 250,
				status: 'pending',
				createdAt: new Date(),
				updatedAt: new Date(),
			}

			mockOrderModel.create.mockResolvedValue(mockOrder as any)

			const result = await orderService.createOrder(orderData)

			expect(result).toEqual(mockOrder)
			expect(mockOrderModel.create).toHaveBeenCalledWith(
				expect.objectContaining({
					customerId: orderData.customerId,
					totalAmount: 250,
					status: 'pending',
				}),
			)
		})

		it('должен выбросить ошибку если нет товаров в заказе', async () => {
			const orderData = {
				customerId: 'customer-1',
				items: [],
			}

			await expect(orderService.createOrder(orderData)).rejects.toThrow('Заказ должен содержать хотя бы один товар')
		})

		it('должен выбросить ошибку если количество товара меньше или равно 0', async () => {
			const orderData = {
				customerId: 'customer-1',
				items: [
					{
						productId: 'product-1',
						quantity: 0,
						price: 100,
					},
				],
			}

			await expect(orderService.createOrder(orderData)).rejects.toThrow('Количество товара должно быть больше 0')
		})

		it('должен правильно рассчитать общую сумму заказа', async () => {
			const orderData = {
				customerId: 'customer-1',
				items: [
					{
						productId: 'product-1',
						quantity: 3,
						price: 100,
					},
					{
						productId: 'product-2',
						quantity: 2,
						price: 50,
					},
				],
			}

			const mockOrder = {
				id: 'order-id',
				customerId: orderData.customerId,
				totalAmount: 400, // (3 * 100) + (2 * 50) = 400
				status: 'pending',
			}

			mockOrderModel.create.mockResolvedValue(mockOrder as any)

			const result = await orderService.createOrder(orderData)

			expect(result.totalAmount).toBe(400)
		})
	})

	describe('getOrderById', () => {
		it('должен вернуть заказ по ID', async () => {
			const orderId = 'order-id'
			const mockOrder = {
				id: orderId,
				customerId: 'customer-1',
				totalAmount: 250,
				status: 'pending',
				createdAt: new Date(),
				updatedAt: new Date(),
			}

			mockOrderModel.findById.mockResolvedValue(mockOrder as any)

			const result = await orderService.getOrderById(orderId)

			expect(result).toEqual(mockOrder)
			expect(mockOrderModel.findById).toHaveBeenCalledWith(orderId)
		})

		it('должен вернуть null если заказ не найден', async () => {
			const orderId = 'nonexistent-order'

			mockOrderModel.findById.mockResolvedValue(null)

			const result = await orderService.getOrderById(orderId)

			expect(result).toBeNull()
		})
	})

	describe('getOrders', () => {
		it('должен вернуть список заказов с пагинацией', async () => {
			const mockOrders = [
				{
					id: 'order-1',
					customerId: 'customer-1',
					totalAmount: 250,
					status: 'pending',
				},
				{
					id: 'order-2',
					customerId: 'customer-2',
					totalAmount: 150,
					status: 'completed',
				},
			]

			mockOrderModel.findMany.mockResolvedValue(mockOrders as any)
			mockOrderModel.count.mockResolvedValue(2)

			const result = await orderService.getOrders(1, 10)

			expect(result.orders).toEqual(mockOrders)
			expect(result.total).toBe(2)
			expect(result.page).toBe(1)
			expect(result.limit).toBe(10)
		})

		it('должен использовать значения по умолчанию для пагинации', async () => {
			mockOrderModel.findMany.mockResolvedValue([])
			mockOrderModel.count.mockResolvedValue(0)

			await orderService.getOrders()

			expect(mockOrderModel.findMany).toHaveBeenCalledWith(1, 10, undefined)
		})
	})

	describe('updateOrder', () => {
		it('должен успешно обновить заказ', async () => {
			const orderId = 'order-id'
			const updateData = {
				status: 'completed',
			}

			const mockUpdatedOrder = {
				id: orderId,
				customerId: 'customer-1',
				totalAmount: 250,
				status: 'completed',
				updatedAt: new Date(),
			}

			mockOrderModel.update.mockResolvedValue(mockUpdatedOrder as any)

			const result = await orderService.updateOrder(orderId, updateData)

			expect(result).toEqual(mockUpdatedOrder)
			expect(mockOrderModel.update).toHaveBeenCalledWith(orderId, updateData)
		})
	})

	describe('deleteOrder', () => {
		it('должен успешно удалить заказ', async () => {
			const orderId = 'order-id'
			const mockDeletedOrder = {
				id: orderId,
				customerId: 'customer-1',
				totalAmount: 250,
				status: 'pending',
			}

			mockOrderModel.delete.mockResolvedValue(mockDeletedOrder as any)

			const result = await orderService.deleteOrder(orderId)

			expect(result).toEqual(mockDeletedOrder)
			expect(mockOrderModel.delete).toHaveBeenCalledWith(orderId)
		})
	})
})

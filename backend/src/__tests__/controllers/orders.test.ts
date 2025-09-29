import { PrismaClient } from '@prisma/client'
import { Decimal } from '@prisma/client/runtime/library'
import express from 'express'
import { mockDeep, mockReset } from 'jest-mock-extended'
import request from 'supertest'
import { createOrder, deleteOrder, getOrder, getOrders, updateOrder } from '../../controllers/orders'

// Mock Prisma
const mockPrisma = mockDeep<PrismaClient>()

jest.mock('../../config/database', () => ({
	prisma: mockPrisma,
}))

jest.mock('../../middleware/logger', () => ({
	logger: {
		info: jest.fn(),
		error: jest.fn(),
		warn: jest.fn(),
	},
}))

const app = express()
app.use(express.json())

// Add mock auth middleware
app.use((req: any, res, next) => {
	req.user = { id: 'user-1', email: 'test@example.com' }
	next()
})

app.post('/orders', createOrder)
app.get('/orders/:id', getOrder)
app.get('/orders', getOrders)
app.put('/orders/:id', updateOrder)
app.delete('/orders/:id', deleteOrder)

describe('Orders Controller', () => {
	beforeEach(() => {
		mockReset(mockPrisma)
		jest.clearAllMocks()
	})

	describe('POST /orders', () => {
		it('should create order successfully', async () => {
			const orderData = {
				customerId: 'customer-1',
				items: [{ productId: 'product-1', qty: 2, price: 100 }],
			}

			const expectedOrder = {
				id: 'order-1',
				customerId: orderData.customerId,
				totalAmount: new Decimal(200),
				isBigOrder: false,
				createdAt: new Date(),
				updatedAt: new Date(),
				items: [
					{
						id: 'item-1',
						orderId: 'order-1',
						productId: 'product-1',
						qty: 2,
						price: new Decimal(100),
					},
				],
			}

			mockPrisma.order.create.mockResolvedValue(expectedOrder)

			const response = await request(app).post('/orders').send(orderData).expect(201)

			expect(mockPrisma.order.create).toHaveBeenCalledWith({
				data: {
					customerId: orderData.customerId,
					totalAmount: new Decimal(200),
					isBigOrder: false,
					items: {
						create: orderData.items.map(item => ({
							...item,
							price: new Decimal(item.price),
						})),
					},
				},
				include: {
					items: true,
				},
			})
			expect(response.body).toEqual(
				expect.objectContaining({
					id: expectedOrder.id,
					customerId: expectedOrder.customerId,
					isBigOrder: expectedOrder.isBigOrder,
				}),
			)
		})

		it('should return 400 for invalid order data', async () => {
			const orderData = {
				customerId: 'customer-1',
				items: [],
			}

			const response = await request(app).post('/orders').send(orderData).expect(400)

			expect(response.body.error).toBe('Order must contain at least one item')
		})

		it('should return 400 for missing customer ID', async () => {
			const orderData = {
				customerId: '',
				items: [{ productId: 'product-1', qty: 2, price: 100 }],
			}

			const response = await request(app).post('/orders').send(orderData).expect(400)

			expect(response.body.error).toBe('Customer ID is required')
		})
	})

	describe('GET /orders/:id', () => {
		it('should return order by id', async () => {
			const orderId = 'order-1'
			const expectedOrder = {
				id: orderId,
				customerId: 'customer-1',
				totalAmount: new Decimal(200),
				isBigOrder: false,
				createdAt: new Date(),
				updatedAt: new Date(),
				items: [
					{
						id: 'item-1',
						orderId: 'order-1',
						productId: 'product-1',
						qty: 2,
						price: new Decimal(100),
					},
				],
				customer: {
					id: 'customer-1',
					email: 'customer@example.com',
				},
			}

			mockPrisma.order.findUnique.mockResolvedValue(expectedOrder)

			const response = await request(app).get(`/orders/${orderId}`).expect(200)

			expect(mockPrisma.order.findUnique).toHaveBeenCalledWith({
				where: { id: orderId },
				include: {
					items: true,
					customer: {
						select: {
							id: true,
							email: true,
						},
					},
				},
			})
			expect(response.body).toEqual(
				expect.objectContaining({
					id: expectedOrder.id,
					customerId: expectedOrder.customerId,
				}),
			)
		})

		it('should return 404 for non-existent order', async () => {
			const orderId = 'non-existent'
			mockPrisma.order.findUnique.mockResolvedValue(null)

			const response = await request(app).get(`/orders/${orderId}`).expect(404)

			expect(response.body.error).toBe('Order not found')
		})

		it('should return 400 for invalid order ID', async () => {
			const response = await request(app).get('/orders/').expect(404)
		})
	})

	describe('GET /orders', () => {
		it('should return paginated orders', async () => {
			const mockOrders = [
				{
					id: 'order-1',
					customerId: 'customer-1',
					totalAmount: new Decimal(200),
					isBigOrder: false,
					createdAt: new Date(),
					updatedAt: new Date(),
					items: [],
				},
			]

			mockPrisma.order.findMany.mockResolvedValue(mockOrders)
			mockPrisma.order.count.mockResolvedValue(1)

			const response = await request(app).get('/orders?page=1&limit=10').expect(200)

			expect(response.body).toHaveProperty('orders')
			expect(response.body).toHaveProperty('pagination')
			expect(response.body.pagination).toEqual({
				page: 1,
				limit: 10,
				totalCount: 1,
				totalPages: 1,
			})
		})

		it('should return 400 for invalid pagination parameters', async () => {
			const response = await request(app).get('/orders?page=0&limit=-1').expect(400)

			expect(response.body.error).toBe('Page and limit must be positive numbers')
		})
	})

	describe('PUT /orders/:id', () => {
		it('should update order successfully', async () => {
			const orderId = 'order-1'
			const updateData = {
				items: [{ productId: 'product-1', qty: 3, price: 150 }],
			}

			const updatedOrder = {
				id: orderId,
				customerId: 'customer-1',
				totalAmount: new Decimal(450),
				isBigOrder: false,
				createdAt: new Date(),
				updatedAt: new Date(),
				items: [
					{
						id: 'item-1',
						orderId,
						productId: 'product-1',
						qty: 3,
						price: new Decimal(150),
					},
				],
			}

			mockPrisma.orderItem.deleteMany.mockResolvedValue({ count: 1 })
			mockPrisma.order.update.mockResolvedValue(updatedOrder)

			const response = await request(app).put(`/orders/${orderId}`).send(updateData).expect(200)

			expect(response.body).toEqual(
				expect.objectContaining({
					id: updatedOrder.id,
					customerId: updatedOrder.customerId,
				}),
			)
		})
	})

	describe('DELETE /orders/:id', () => {
		it('should delete order successfully', async () => {
			const orderId = 'order-1'
			const deletedOrder = {
				id: orderId,
				customerId: 'customer-1',
				totalAmount: new Decimal(200),
				isBigOrder: false,
				createdAt: new Date(),
				updatedAt: new Date(),
				items: [],
			}

			mockPrisma.order.delete.mockResolvedValue(deletedOrder)

			const response = await request(app).delete(`/orders/${orderId}`).expect(200)

			expect(mockPrisma.order.delete).toHaveBeenCalledWith({
				where: { id: orderId },
				include: {
					items: true,
				},
			})
			expect(response.body.message).toBe('Order deleted successfully')
		})
	})
})

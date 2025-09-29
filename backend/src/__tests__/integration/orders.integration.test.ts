import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import request from 'supertest'
import app from '../../../app'

const prisma = new PrismaClient()

describe('Orders Integration Tests', () => {
	let authToken: string
	let testUser: any
	let testCustomer: any

	beforeAll(async () => {
		// Clean up database
		await prisma.orderItem.deleteMany()
		await prisma.order.deleteMany()
		await prisma.user.deleteMany()

		// Create test user for authentication
		const hashedPassword = await bcrypt.hash('testpassword123', 12)
		testUser = await prisma.user.create({
			data: {
				email: 'test@example.com',
				passwordHash: hashedPassword,
			},
		})

		// Create test customer
		const customerHashedPassword = await bcrypt.hash('customerpass123', 12)
		testCustomer = await prisma.user.create({
			data: {
				email: 'customer@example.com',
				passwordHash: customerHashedPassword,
			},
		})

		// Login to get auth token
		const loginResponse = await request(app).post('/api/auth/login').send({
			email: 'test@example.com',
			password: 'testpassword123',
		})

		authToken = loginResponse.body.token
	})

	afterAll(async () => {
		// Clean up
		await prisma.orderItem.deleteMany()
		await prisma.order.deleteMany()
		await prisma.user.deleteMany()
		await prisma.$disconnect()
	})

	describe('Order CRUD Operations', () => {
		let createdOrderId: string

		it('should create a new order', async () => {
			const orderData = {
				customerId: testCustomer.id,
				items: [
					{
						productId: 'product-1',
						qty: 2,
						price: 100,
					},
					{
						productId: 'product-2',
						qty: 1,
						price: 50,
					},
				],
			}

			const response = await request(app)
				.post('/api/orders')
				.set('Authorization', `Bearer ${authToken}`)
				.send(orderData)
				.expect(201)

			expect(response.body).toHaveProperty('id')
			expect(response.body.customerId).toBe(testCustomer.id)
			expect(response.body.totalAmount).toBe('250.00')
			expect(response.body.isBigOrder).toBe(false)
			expect(response.body.items).toHaveLength(2)

			createdOrderId = response.body.id
		})

		it('should create a big order', async () => {
			const orderData = {
				customerId: testCustomer.id,
				items: [
					{
						productId: 'expensive-product',
						qty: 1,
						price: 15000,
					},
				],
			}

			const response = await request(app)
				.post('/api/orders')
				.set('Authorization', `Bearer ${authToken}`)
				.send(orderData)
				.expect(201)

			expect(response.body.totalAmount).toBe('15000.00')
			expect(response.body.isBigOrder).toBe(true)
		})

		it('should get order by ID', async () => {
			const response = await request(app)
				.get(`/api/orders/${createdOrderId}`)
				.set('Authorization', `Bearer ${authToken}`)
				.expect(200)

			expect(response.body.id).toBe(createdOrderId)
			expect(response.body.customerId).toBe(testCustomer.id)
			expect(response.body.items).toHaveLength(2)
			expect(response.body).toHaveProperty('customer')
		})

		it('should get all orders with pagination', async () => {
			const response = await request(app)
				.get('/api/orders?page=1&limit=10')
				.set('Authorization', `Bearer ${authToken}`)
				.expect(200)

			expect(response.body).toHaveProperty('orders')
			expect(response.body).toHaveProperty('pagination')
			expect(response.body.pagination.page).toBe(1)
			expect(response.body.pagination.limit).toBe(10)
			expect(response.body.orders.length).toBeGreaterThan(0)
		})

		it('should update an order', async () => {
			const updateData = {
				items: [
					{
						productId: 'updated-product',
						qty: 3,
						price: 200,
					},
				],
			}

			const response = await request(app)
				.put(`/api/orders/${createdOrderId}`)
				.set('Authorization', `Bearer ${authToken}`)
				.send(updateData)
				.expect(200)

			expect(response.body.totalAmount).toBe('600.00')
			expect(response.body.items).toHaveLength(1)
			expect(response.body.items[0].productId).toBe('updated-product')
		})

		it('should delete an order', async () => {
			const response = await request(app)
				.delete(`/api/orders/${createdOrderId}`)
				.set('Authorization', `Bearer ${authToken}`)
				.expect(200)

			expect(response.body.message).toBe('Order deleted successfully')

			// Verify order is deleted
			await request(app).get(`/api/orders/${createdOrderId}`).set('Authorization', `Bearer ${authToken}`).expect(404)
		})
	})

	describe('Order Validation', () => {
		it('should reject order with empty items', async () => {
			const orderData = {
				customerId: testCustomer.id,
				items: [],
			}

			const response = await request(app)
				.post('/api/orders')
				.set('Authorization', `Bearer ${authToken}`)
				.send(orderData)
				.expect(400)

			expect(response.body.error).toBe('Order must contain at least one item')
		})

		it('should reject order with invalid quantity', async () => {
			const orderData = {
				customerId: testCustomer.id,
				items: [
					{
						productId: 'product-1',
						qty: 0,
						price: 100,
					},
				],
			}

			const response = await request(app)
				.post('/api/orders')
				.set('Authorization', `Bearer ${authToken}`)
				.send(orderData)
				.expect(400)

			expect(response.body.error).toContain('Quantity must be a positive integer')
		})

		it('should reject order with invalid price', async () => {
			const orderData = {
				customerId: testCustomer.id,
				items: [
					{
						productId: 'product-1',
						qty: 1,
						price: -10,
					},
				],
			}

			const response = await request(app)
				.post('/api/orders')
				.set('Authorization', `Bearer ${authToken}`)
				.send(orderData)
				.expect(400)

			expect(response.body.error).toContain('Price must be a positive number')
		})

		it('should reject order without authentication', async () => {
			const orderData = {
				customerId: testCustomer.id,
				items: [
					{
						productId: 'product-1',
						qty: 1,
						price: 100,
					},
				],
			}

			await request(app).post('/api/orders').send(orderData).expect(401)
		})
	})

	describe('Analytics Integration', () => {
		beforeEach(async () => {
			// Create some test orders for analytics
			await prisma.order.create({
				data: {
					customerId: testCustomer.id,
					totalAmount: 500,
					isBigOrder: false,
					items: {
						create: [
							{
								productId: 'analytics-product-1',
								qty: 2,
								price: 250,
							},
						],
					},
				},
			})

			await prisma.order.create({
				data: {
					customerId: testCustomer.id,
					totalAmount: 12000,
					isBigOrder: true,
					items: {
						create: [
							{
								productId: 'analytics-product-2',
								qty: 1,
								price: 12000,
							},
						],
					},
				},
			})
		})

		it('should get weekly analytics', async () => {
			const response = await request(app)
				.get('/api/analytics/weekly')
				.set('Authorization', `Bearer ${authToken}`)
				.expect(200)

			expect(response.body).toHaveProperty('ordersCount')
			expect(response.body).toHaveProperty('totalAmount')
			expect(response.body).toHaveProperty('bigOrdersCount')
			expect(response.body).toHaveProperty('uniqueCustomers')

			expect(response.body.ordersCount).toBeGreaterThan(0)
			expect(response.body.bigOrdersCount).toBeGreaterThan(0)
			expect(response.body.uniqueCustomers).toBeGreaterThan(0)
		})

		it('should get monthly analytics', async () => {
			const response = await request(app)
				.get('/api/analytics/monthly')
				.set('Authorization', `Bearer ${authToken}`)
				.expect(200)

			expect(response.body).toHaveProperty('ordersCount')
			expect(response.body).toHaveProperty('totalAmount')
			expect(response.body).toHaveProperty('bigOrdersCount')
			expect(response.body).toHaveProperty('uniqueCustomers')
		})

		it('should get customer analytics', async () => {
			const response = await request(app)
				.get(`/api/analytics/customer/${testCustomer.id}`)
				.set('Authorization', `Bearer ${authToken}`)
				.expect(200)

			expect(response.body).toHaveProperty('customerId')
			expect(response.body).toHaveProperty('ordersCount')
			expect(response.body).toHaveProperty('totalAmount')
			expect(response.body).toHaveProperty('bigOrdersCount')
			expect(response.body).toHaveProperty('averageOrderValue')

			expect(response.body.customerId).toBe(testCustomer.id)
			expect(response.body.ordersCount).toBeGreaterThan(0)
		})
	})
})

import { Decimal } from '@prisma/client/runtime/library'
import { OrderAnalytics, OrderCreateInput, OrderModel, OrderWithItems } from '../models/Order'

export interface OrderItemInput {
	productId: string
	qty: number
	price: number
}

export class OrderService {
	constructor(private orderModel: OrderModel) {}

	calculateTotalAmount(items: OrderItemInput[]): number {
		return items.reduce((total, item) => total + item.qty * item.price, 0)
	}

	isBigOrder(totalAmount: number): boolean {
		return totalAmount >= 10000
	}

	validateOrderItems(items: OrderItemInput[]): void {
		if (!items || items.length === 0) {
			throw new Error('Заказ должен содержать минимум один товар')
		}

		items.forEach((item, index) => {
			if (!item.productId || typeof item.productId !== 'string') {
				throw new Error(`Товар ${index + 1}: ID товара обязателен`)
			}
			if (!Number.isInteger(item.qty) || item.qty <= 0) {
				throw new Error(`Товар ${index + 1}: Количество должно быть положительным целым числом`)
			}
			if (typeof item.price !== 'number' || item.price <= 0) {
				throw new Error(`Товар ${index + 1}: Цена должна быть положительным числом`)
			}
		})
	}

	async createOrder(customerId: string, items: OrderItemInput[]): Promise<OrderWithItems> {
		this.validateOrderItems(items)

		if (!customerId || typeof customerId !== 'string') {
			throw new Error('ID клиента обязателен')
		}

		const totalAmount = this.calculateTotalAmount(items)
		const isBigOrder = this.isBigOrder(totalAmount)

		const orderData: OrderCreateInput = {
			customerId,
			items: items.map(item => ({
				...item,
				price: new Decimal(item.price),
			})),
			totalAmount: new Decimal(totalAmount),
			isBigOrder,
		}

		return this.orderModel.create(orderData)
	}

	async getOrder(id: string): Promise<OrderWithItems | null> {
		if (!id || typeof id !== 'string') {
			throw new Error('Order ID is required')
		}

		return this.orderModel.findById(id)
	}

	async getOrders(params?: {
		skip?: number
		take?: number
		customerId?: string
		orderBy?: {
			createdAt?: 'asc' | 'desc'
			totalAmount?: 'asc' | 'desc'
		}
	}): Promise<OrderWithItems[]> {
		return this.orderModel.findMany(params)
	}

	async updateOrder(id: string, items: OrderItemInput[]): Promise<OrderWithItems> {
		if (!id || typeof id !== 'string') {
			throw new Error('Order ID is required')
		}

		this.validateOrderItems(items)

		const totalAmount = this.calculateTotalAmount(items)
		const isBigOrder = this.isBigOrder(totalAmount)

		const updateData: Partial<OrderCreateInput> = {
			items: items.map(item => ({
				...item,
				price: new Decimal(item.price),
			})),
			totalAmount: new Decimal(totalAmount),
			isBigOrder,
		}

		return this.orderModel.update(id, updateData)
	}

	async deleteOrder(id: string): Promise<OrderWithItems> {
		if (!id || typeof id !== 'string') {
			throw new Error('Order ID is required')
		}

		return this.orderModel.delete(id)
	}

	async getWeeklyAnalytics(): Promise<OrderAnalytics> {
		return this.orderModel.getWeeklyAnalytics()
	}

	async getOrderCount(customerId?: string): Promise<number> {
		return this.orderModel.count(customerId)
	}
}

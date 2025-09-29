import { Order, OrderItem, PrismaClient } from '@prisma/client'
import { Decimal } from '@prisma/client/runtime/library'

export type OrderWithItems = Order & {
	items: OrderItem[]
}

export type OrderCreateInput = {
	customerId: string
	items: {
		productId: string
		qty: number
		price: Decimal
	}[]
	totalAmount: Decimal
	isBigOrder: boolean
}

export type OrderAnalytics = {
	ordersCount: number
	totalAmount: number
	bigOrdersCount: number
	uniqueCustomers: number
}

export class OrderModel {
	constructor(private prisma: PrismaClient) {}

	async create(data: OrderCreateInput): Promise<OrderWithItems> {
		const order = await this.prisma.order.create({
			data: {
				customerId: data.customerId,
				totalAmount: data.totalAmount,
				isBigOrder: data.isBigOrder,
				items: {
					create: data.items,
				},
			},
			include: {
				items: true,
			},
		})
		return order
	}

	async findById(id: string): Promise<OrderWithItems | null> {
		return await this.prisma.order.findUnique({
			where: { id },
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
	}

	async findMany(params?: {
		skip?: number
		take?: number
		customerId?: string
		orderBy?: {
			createdAt?: 'asc' | 'desc'
			totalAmount?: 'asc' | 'desc'
		}
	}): Promise<OrderWithItems[]> {
		return await this.prisma.order.findMany({
			skip: params?.skip,
			take: params?.take,
			where: params?.customerId ? { customerId: params.customerId } : undefined,
			orderBy: params?.orderBy || { createdAt: 'desc' },
			include: {
				items: true,
			},
		})
	}

	async update(id: string, data: Partial<OrderCreateInput>): Promise<OrderWithItems> {
		const updateData: any = {
			totalAmount: data.totalAmount,
			isBigOrder: data.isBigOrder,
		}

		if (data.items) {
			// Delete existing items and create new ones
			await this.prisma.orderItem.deleteMany({
				where: { orderId: id },
			})
			updateData.items = {
				create: data.items,
			}
		}

		return await this.prisma.order.update({
			where: { id },
			data: updateData,
			include: {
				items: true,
			},
		})
	}

	async delete(id: string): Promise<OrderWithItems> {
		return await this.prisma.order.delete({
			where: { id },
			include: {
				items: true,
			},
		})
	}

	async getWeeklyAnalytics(): Promise<OrderAnalytics> {
		const weekAgo = new Date()
		weekAgo.setDate(weekAgo.getDate() - 7)

		const result = await this.prisma.order.aggregate({
			where: {
				createdAt: {
					gte: weekAgo,
				},
			},
			_count: {
				id: true,
			},
			_sum: {
				totalAmount: true,
			},
		})

		const bigOrdersCount = await this.prisma.order.count({
			where: {
				createdAt: {
					gte: weekAgo,
				},
				isBigOrder: true,
			},
		})

		const uniqueCustomers = await this.prisma.order.groupBy({
			by: ['customerId'],
			where: {
				createdAt: {
					gte: weekAgo,
				},
			},
		})

		return {
			ordersCount: result._count.id || 0,
			totalAmount: result._sum.totalAmount ? parseFloat(result._sum.totalAmount.toString()) : 0,
			bigOrdersCount,
			uniqueCustomers: uniqueCustomers.length,
		}
	}

	async count(customerId?: string): Promise<number> {
		return await this.prisma.order.count({
			where: customerId ? { customerId } : undefined,
		})
	}
}

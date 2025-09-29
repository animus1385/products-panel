import { Response } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../middleware/auth'
import { logger } from '../middleware/logger'
import { OrderModel } from '../models/Order'
import { OrderService } from '../services/OrderService'

const orderModel = new OrderModel(prisma)
const orderService = new OrderService(orderModel)

export const getWeeklyAnalytics = async (req: AuthRequest, res: Response) => {
	try {
		const analytics = await orderService.getWeeklyAnalytics()

		logger.info('Недельная аналитика успешно получена', {
			ordersCount: analytics.ordersCount,
			totalAmount: analytics.totalAmount,
			bigOrdersCount: analytics.bigOrdersCount,
			uniqueCustomers: analytics.uniqueCustomers,
			userId: req.user?.id,
		})

		res.json(analytics)
	} catch (error) {
		logger.error('Ошибка получения недельной аналитики', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			userId: req.user?.id,
		})

		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const getMonthlyAnalytics = async (req: AuthRequest, res: Response) => {
	try {
		// Для месячной аналитики создаем кастомный запрос
		const monthAgo = new Date()
		monthAgo.setMonth(monthAgo.getMonth() - 1)

		const result = await prisma.order.aggregate({
			where: {
				createdAt: {
					gte: monthAgo,
				},
			},
			_count: {
				id: true,
			},
			_sum: {
				totalAmount: true,
			},
		})

		const bigOrdersCount = await prisma.order.count({
			where: {
				createdAt: {
					gte: monthAgo,
				},
				isBigOrder: true,
			},
		})

		const uniqueCustomers = await prisma.order.groupBy({
			by: ['customerId'],
			where: {
				createdAt: {
					gte: monthAgo,
				},
			},
		})

		const analytics = {
			ordersCount: result._count.id || 0,
			totalAmount: result._sum.totalAmount ? parseFloat(result._sum.totalAmount.toString()) : 0,
			bigOrdersCount,
			uniqueCustomers: uniqueCustomers.length,
		}

		logger.info('Месячная аналитика успешно получена', {
			...analytics,
			userId: req.user?.id,
		})

		res.json(analytics)
	} catch (error) {
		logger.error('Ошибка получения месячной аналитики', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			userId: req.user?.id,
		})

		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const getCustomerAnalytics = async (req: AuthRequest, res: Response) => {
	try {
		const { customerId } = req.params

		if (!customerId) {
			return res.status(400).json({ error: 'ID клиента обязателен' })
		}

		const orders = await orderService.getOrders({ customerId })
		const orderCount = await orderService.getOrderCount(customerId)

		const totalAmount = orders.reduce((sum, order) => sum + parseFloat(order.totalAmount.toString()), 0)
		const bigOrdersCount = orders.filter(order => order.isBigOrder).length
		const averageOrderValue = orderCount > 0 ? totalAmount / orderCount : 0

		const analytics = {
			customerId,
			ordersCount: orderCount,
			totalAmount,
			bigOrdersCount,
			averageOrderValue,
			lastOrderDate: orders.length > 0 ? orders[0].createdAt : null,
		}

		logger.info('Аналитика клиента успешно получена', {
			customerId,
			analytics,
			userId: req.user?.id,
		})

		res.json(analytics)
	} catch (error) {
		logger.error('Ошибка получения аналитики клиента', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			customerId: req.params.customerId,
			userId: req.user?.id,
		})

		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

// Новые эндпоинты для расширенной аналитики
export const getOrdersByDateRange = async (req: AuthRequest, res: Response) => {
	try {
		const { startDate, endDate } = req.query

		if (!startDate || !endDate) {
			return res.status(400).json({ error: 'Начальная и конечная даты обязательны' })
		}

		const start = new Date(startDate as string)
		const end = new Date(endDate as string)

		const orders = await prisma.order.findMany({
			where: {
				createdAt: {
					gte: start,
					lte: end,
				},
			},
			include: {
				items: {
					include: {
						product: true,
					},
				},
				customer: {
					select: {
						id: true,
						email: true,
						firstName: true,
						lastName: true,
					},
				},
			},
			orderBy: {
				createdAt: 'desc',
			},
		})

		logger.info('Заказы по диапазону дат успешно получены', {
			startDate,
			endDate,
			ordersCount: orders.length,
			userId: req.user?.id,
		})

		res.json(orders)
	} catch (error) {
		logger.error('Ошибка получения заказов по диапазону дат', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			userId: req.user?.id,
		})

		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const getTopProducts = async (req: AuthRequest, res: Response) => {
	try {
		const { limit = 10 } = req.query

		const topProducts = await prisma.orderItem.groupBy({
			by: ['productId'],
			_sum: {
				qty: true,
				price: true,
			},
			_count: {
				id: true,
			},
			orderBy: {
				_sum: {
					qty: 'desc',
				},
			},
			take: parseInt(limit as string),
		})

		// Получаем информацию о товарах
		const productIds = topProducts.map(item => item.productId)
		const products = await prisma.product.findMany({
			where: {
				id: {
					in: productIds,
				},
			},
		})

		const result = topProducts.map(item => {
			const product = products.find(p => p.id === item.productId)
			return {
				productId: item.productId,
				productName: product?.name || 'Неизвестный товар',
				productCategory: product?.category || 'Без категории',
				totalQuantity: item._sum.qty || 0,
				totalRevenue: item._sum.price ? parseFloat(item._sum.price.toString()) : 0,
				orderCount: item._count.id || 0,
			}
		})

		logger.info('Топ товары успешно получены', {
			limit,
			productsCount: result.length,
			userId: req.user?.id,
		})

		res.json(result)
	} catch (error) {
		logger.error('Ошибка получения топ товаров', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			userId: req.user?.id,
		})

		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const getRevenueByPeriod = async (req: AuthRequest, res: Response) => {
	try {
		const { period = 'week' } = req.query

		let startDate: Date
		const endDate = new Date()

		switch (period) {
			case 'week':
				startDate = new Date()
				startDate.setDate(startDate.getDate() - 7)
				break
			case 'month':
				startDate = new Date()
				startDate.setMonth(startDate.getMonth() - 1)
				break
			case 'quarter':
				startDate = new Date()
				startDate.setMonth(startDate.getMonth() - 3)
				break
			case 'year':
				startDate = new Date()
				startDate.setFullYear(startDate.getFullYear() - 1)
				break
			default:
				startDate = new Date()
				startDate.setDate(startDate.getDate() - 7)
		}

		// Получаем данные по дням
		const dailyRevenue = await prisma.order.groupBy({
			by: ['createdAt'],
			_sum: {
				totalAmount: true,
			},
			_count: {
				id: true,
			},
			where: {
				createdAt: {
					gte: startDate,
					lte: endDate,
				},
			},
			orderBy: {
				createdAt: 'asc',
			},
		})

		const result = dailyRevenue.map(item => ({
			date: item.createdAt.toISOString().split('T')[0],
			revenue: item._sum.totalAmount ? parseFloat(item._sum.totalAmount.toString()) : 0,
			ordersCount: item._count.id || 0,
		}))

		logger.info('Доходы по периоду успешно получены', {
			period,
			startDate: startDate.toISOString(),
			endDate: endDate.toISOString(),
			dataPoints: result.length,
			userId: req.user?.id,
		})

		res.json(result)
	} catch (error) {
		logger.error('Ошибка получения доходов по периоду', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			userId: req.user?.id,
		})

		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

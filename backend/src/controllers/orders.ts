import { Response } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../middleware/auth'
import { logger } from '../middleware/logger'
import { OrderModel } from '../models/Order'
import { OrderService } from '../services/OrderService'

const orderModel = new OrderModel(prisma)
const orderService = new OrderService(orderModel)

export const createOrder = async (req: AuthRequest, res: Response) => {
	try {
		const { customerId, items } = req.body
		const order = await orderService.createOrder(customerId, items)

		logger.info('Заказ успешно создан', {
			orderId: order.id,
			customerId: order.customerId,
			totalAmount: order.totalAmount.toString(),
			isBigOrder: order.isBigOrder,
			itemsCount: order.items.length,
			userId: req.user?.id,
		})

		res.status(201).json(order)
	} catch (error) {
		logger.error('Ошибка создания заказа', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			customerId: req.body.customerId,
			userId: req.user?.id,
		})

		if (error instanceof Error) {
			// Обработка ошибок валидации
			if (
				error.message.includes('должен содержать минимум один товар') ||
				error.message.includes('обязателен') ||
				error.message.includes('должен быть')
			) {
				return res.status(400).json({ error: error.message })
			}
		}

		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const getOrder = async (req: AuthRequest, res: Response) => {
	try {
		const { id } = req.params
		const order = await orderService.getOrder(id)

		if (!order) {
			logger.warn('Order not found', { orderId: id, userId: req.user?.id })
			return res.status(404).json({ error: 'Order not found' })
		}

		logger.info('Order retrieved successfully', { orderId: id, userId: req.user?.id })
		res.json(order)
	} catch (error) {
		logger.error('Get order failed', {
			error: error instanceof Error ? error.message : 'Unknown error',
			orderId: req.params.id,
			userId: req.user?.id,
		})

		if (error instanceof Error && error.message.includes('Order ID is required')) {
			return res.status(400).json({ error: error.message })
		}

		res.status(500).json({ error: 'Internal server error' })
	}
}

export const getOrders = async (req: AuthRequest, res: Response) => {
	try {
		const { page = '1', limit = '10', customerId, orderBy } = req.query

		const pageNum = parseInt(page as string, 10)
		const limitNum = parseInt(limit as string, 10)

		if (pageNum < 1 || limitNum < 1) {
			return res.status(400).json({ error: 'Page and limit must be positive numbers' })
		}

		const skip = (pageNum - 1) * limitNum
		const orderByParam = orderBy === 'amount' ? { totalAmount: 'desc' as const } : { createdAt: 'desc' as const }

		const orders = await orderService.getOrders({
			skip,
			take: limitNum,
			customerId: customerId as string,
			orderBy: orderByParam,
		})

		const totalCount = await orderService.getOrderCount(customerId as string)

		logger.info('Orders retrieved successfully', {
			count: orders.length,
			page: pageNum,
			limit: limitNum,
			totalCount,
			userId: req.user?.id,
		})

		res.json({
			orders,
			pagination: {
				page: pageNum,
				limit: limitNum,
				totalCount,
				totalPages: Math.ceil(totalCount / limitNum),
			},
		})
	} catch (error) {
		logger.error('Get orders failed', {
			error: error instanceof Error ? error.message : 'Unknown error',
			userId: req.user?.id,
		})

		res.status(500).json({ error: 'Internal server error' })
	}
}

export const updateOrder = async (req: AuthRequest, res: Response) => {
	try {
		const { id } = req.params
		const { items } = req.body

		const order = await orderService.updateOrder(id, items)

		logger.info('Order updated successfully', {
			orderId: order.id,
			totalAmount: order.totalAmount.toString(),
			isBigOrder: order.isBigOrder,
			itemsCount: order.items.length,
			userId: req.user?.id,
		})

		res.json(order)
	} catch (error) {
		logger.error('Order update failed', {
			error: error instanceof Error ? error.message : 'Unknown error',
			orderId: req.params.id,
			userId: req.user?.id,
		})

		if (error instanceof Error) {
			if (
				error.message.includes('Order ID is required') ||
				error.message.includes('must contain at least one item') ||
				error.message.includes('required') ||
				error.message.includes('must be')
			) {
				return res.status(400).json({ error: error.message })
			}
		}

		res.status(500).json({ error: 'Internal server error' })
	}
}

export const deleteOrder = async (req: AuthRequest, res: Response) => {
	try {
		const { id } = req.params
		const order = await orderService.deleteOrder(id)

		logger.info('Order deleted successfully', {
			orderId: order.id,
			userId: req.user?.id,
		})

		res.json({ message: 'Order deleted successfully', order })
	} catch (error) {
		logger.error('Order deletion failed', {
			error: error instanceof Error ? error.message : 'Unknown error',
			orderId: req.params.id,
			userId: req.user?.id,
		})

		if (error instanceof Error && error.message.includes('Order ID is required')) {
			return res.status(400).json({ error: error.message })
		}

		res.status(500).json({ error: 'Internal server error' })
	}
}

export const getRecentOrders = async (req: AuthRequest, res: Response) => {
	try {
		const { limit = 5 } = req.query

		const recentOrders = await prisma.order.findMany({
			take: parseInt(limit as string),
			orderBy: {
				createdAt: 'desc',
			},
			include: {
				customer: {
					select: {
						id: true,
						email: true,
						firstName: true,
						lastName: true,
					},
				},
				items: {
					include: {
						product: {
							select: {
								name: true,
								category: true,
							},
						},
					},
				},
			},
		})

		logger.info('Последние заказы успешно получены', {
			ordersCount: recentOrders.length,
			limit,
			userId: req.user?.id,
		})

		res.json(recentOrders)
	} catch (error) {
		logger.error('Ошибка получения последних заказов', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			userId: req.user?.id,
		})

		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

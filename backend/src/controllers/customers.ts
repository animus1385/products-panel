import { Response } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../middleware/auth'
import { logger } from '../middleware/logger'
import { UserModel } from '../models/User'

const userModel = new UserModel(prisma)

export const getCustomers = async (req: AuthRequest, res: Response) => {
	try {
		const page = parseInt(req.query.page as string) || 1
		const limit = parseInt(req.query.limit as string) || 50
		const search = req.query.search as string

		const customers = await userModel.findMany(page, limit, search)
		const totalCount = await userModel.count()

		logger.info('Список клиентов успешно получен', {
			page,
			limit,
			search,
			customersCount: customers.length,
			totalCount,
			userId: req.user?.id,
		})

		res.json({
			data: customers,
			meta: {
				total: totalCount,
				page,
				limit,
				totalPages: Math.ceil(totalCount / limit),
			},
		})
	} catch (error) {
		logger.error('Ошибка получения списка клиентов', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			userId: req.user?.id,
		})
		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const getCustomer = async (req: AuthRequest, res: Response) => {
	try {
		const { id } = req.params
		const customer = await userModel.findById(id)

		if (!customer) {
			logger.warn('Клиент не найден', { customerId: id, userId: req.user?.id })
			return res.status(404).json({ error: 'Клиент не найден' })
		}

		logger.info('Клиент успешно получен', { customerId: id, userId: req.user?.id })
		res.json(customer)
	} catch (error) {
		logger.error('Ошибка получения клиента', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			customerId: req.params.id,
			userId: req.user?.id,
		})
		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

import { Request, Response } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../middleware/auth'
import { logger } from '../middleware/logger'
import { UserModel } from '../models/User'
import { AuthService } from '../services/AuthService'

const userModel = new UserModel(prisma)
const authService = new AuthService(userModel)

export const register = async (req: Request, res: Response) => {
	try {
		const { email, password } = req.body
		const result = await authService.register(email, password)

		logger.info('Пользователь успешно зарегистрирован', { userId: result.user.id, email: result.user.email })
		res.status(201).json(result)
	} catch (error) {
		logger.error('Ошибка регистрации', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			email: req.body.email,
		})

		if (error instanceof Error) {
			// Обработка известных ошибок валидации
			if (error.message.includes('User already exists')) {
				return res.status(409).json({ error: error.message })
			}
			if (error.message.includes('Email') || error.message.includes('Password')) {
				return res.status(400).json({ error: error.message })
			}
		}

		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const login = async (req: Request, res: Response) => {
	try {
		const { email, password } = req.body
		const result = await authService.login(email, password)

		logger.info('Пользователь успешно вошел в систему', { userId: result.user.id, email: result.user.email })
		res.json(result)
	} catch (error) {
		logger.error('Ошибка входа в систему', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			email: req.body.email,
		})

		if (error instanceof Error) {
			// Обработка известных ошибок валидации
			if (error.message.includes('Invalid credentials')) {
				return res.status(401).json({ error: 'Invalid credentials' })
			}
			if (error.message.includes('Email') || error.message.includes('Password')) {
				return res.status(400).json({ error: error.message })
			}
		}

		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const changePassword = async (req: AuthRequest, res: Response) => {
	try {
		const { currentPassword, newPassword } = req.body
		const userId = req.user!.id

		const result = await authService.changePassword(userId, currentPassword, newPassword)

		logger.info('Password changed successfully', { userId })
		res.json({ message: 'Password changed successfully', user: result })
	} catch (error) {
		logger.error('Password change failed', {
			error: error instanceof Error ? error.message : 'Unknown error',
			userId: req.user?.id,
		})

		if (error instanceof Error) {
			if (error.message.includes('Current password is incorrect')) {
				return res.status(401).json({ error: error.message })
			}
			if (error.message.includes('Password')) {
				return res.status(400).json({ error: error.message })
			}
		}

		res.status(500).json({ error: 'Internal server error' })
	}
}

export const getProfile = async (req: AuthRequest, res: Response) => {
	try {
		const userId = req.user!.id
		const user = await authService.getUserById(userId)

		if (!user) {
			return res.status(404).json({ error: 'User not found' })
		}

		res.json(user)
	} catch (error) {
		logger.error('Get profile failed', {
			error: error instanceof Error ? error.message : 'Unknown error',
			userId: req.user?.id,
		})
		res.status(500).json({ error: 'Internal server error' })
	}
}

export const refreshToken = async (req: AuthRequest, res: Response) => {
	try {
		const currentToken = req.header('Authorization')?.replace('Bearer ', '')
		if (!currentToken) {
			return res.status(401).json({ error: 'No token provided' })
		}

		const newToken = authService.refreshToken(currentToken)

		logger.info('Token refreshed successfully', { userId: req.user?.id })
		res.json({ token: newToken })
	} catch (error) {
		logger.error('Token refresh failed', {
			error: error instanceof Error ? error.message : 'Unknown error',
			userId: req.user?.id,
		})

		if (error instanceof Error) {
			if (error.message.includes('expired') || error.message.includes('invalid')) {
				return res.status(401).json({ error: error.message })
			}
		}

		res.status(500).json({ error: 'Internal server error' })
	}
}

export const updateProfile = async (req: AuthRequest, res: Response) => {
	try {
		const userId = req.user?.id
		if (!userId) {
			return res.status(401).json({ error: 'Не авторизован' })
		}

		const { firstName, lastName, phone, street, city, postalCode, country } = req.body

		const updatedUser = await prisma.user.update({
			where: { id: userId },
			data: {
				firstName,
				lastName,
				phone,
				street,
				city,
				postalCode,
				country,
			},
			select: {
				id: true,
				email: true,
				firstName: true,
				lastName: true,
				phone: true,
				street: true,
				city: true,
				postalCode: true,
				country: true,
				createdAt: true,
				updatedAt: true,
			},
		})

		logger.info('Профиль пользователя успешно обновлен', {
			userId,
			updatedFields: Object.keys(req.body),
		})

		res.json(updatedUser)
	} catch (error) {
		logger.error('Ошибка обновления профиля', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			userId: req.user?.id,
		})

		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

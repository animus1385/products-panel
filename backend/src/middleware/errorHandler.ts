import { NextFunction, Request, Response } from 'express'
import { logger } from './logger'

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
	logger.error('Ошибка сервера', {
		error: err.message,
		stack: err.stack,
		url: req.url,
		method: req.method,
		ip: req.ip,
		userAgent: req.get('User-Agent'),
	})

	// Обработка различных типов ошибок
	if (err.name === 'ValidationError') {
		return res.status(400).json({
			error: 'Ошибка валидации данных',
			details: err.message,
		})
	}

	if (err.name === 'UnauthorizedError') {
		return res.status(401).json({
			error: 'Не авторизован',
			message: 'Требуется аутентификация',
		})
	}

	if (err.name === 'ForbiddenError') {
		return res.status(403).json({
			error: 'Доступ запрещен',
			message: 'Недостаточно прав для выполнения операции',
		})
	}

	if (err.name === 'NotFoundError') {
		return res.status(404).json({
			error: 'Ресурс не найден',
			message: err.message,
		})
	}

	if (err.name === 'ConflictError') {
		return res.status(409).json({
			error: 'Конфликт данных',
			message: err.message,
		})
	}

	// Ошибки базы данных
	if (err.name === 'PrismaClientKnownRequestError') {
		return res.status(400).json({
			error: 'Ошибка базы данных',
			message: 'Некорректные данные запроса',
		})
	}

	if (err.name === 'PrismaClientUnknownRequestError') {
		return res.status(500).json({
			error: 'Ошибка базы данных',
			message: 'Неизвестная ошибка базы данных',
		})
	}

	// Общая ошибка сервера
	res.status(500).json({
		error: 'Внутренняя ошибка сервера',
		message: process.env.NODE_ENV === 'development' ? err.message : 'Что-то пошло не так',
	})
}

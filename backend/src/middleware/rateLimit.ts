import rateLimit from 'express-rate-limit'
import { logger } from './logger'

export const authLimiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 минут
	max: 50, // ограничить каждый IP до 50 запросов за windowMs (увеличено для разработки)
	message: {
		error: 'Слишком много попыток авторизации, попробуйте позже',
	},
	skipSuccessfulRequests: true,
	handler: (req, res) => {
		logger.warn('Достигнут лимит авторизации', { ip: req.ip, userAgent: req.get('User-Agent') })
		res.status(429).json({
			error: 'Слишком много попыток авторизации, попробуйте позже',
		})
	},
})

export const apiLimiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 минут
	max: 1000, // ограничить каждый IP до 1000 запросов за windowMs (увеличено для разработки)
	message: {
		error: 'Слишком много запросов, попробуйте позже',
	},
	skipSuccessfulRequests: true, // не считать успешные запросы
	handler: (req, res) => {
		logger.warn('Достигнут лимит API', { ip: req.ip, userAgent: req.get('User-Agent') })
		res.status(429).json({
			error: 'Слишком много запросов, попробуйте позже',
		})
	},
})

export const rateLimitMiddleware = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 минут
	max: 5000, // ограничить каждый IP до 5000 запросов за windowMs (увеличено для разработки)
	message: {
		error: 'Слишком много запросов с этого IP, попробуйте позже',
	},
	skipSuccessfulRequests: true, // не считать успешные запросы
	standardHeaders: true, // Возвращать информацию о лимите в заголовках `RateLimit-*`
	legacyHeaders: false, // Отключить заголовки `X-RateLimit-*`
	handler: (req, res) => {
		logger.warn('Достигнут общий лимит', { ip: req.ip, userAgent: req.get('User-Agent') })
		res.status(429).json({
			error: 'Слишком много запросов с этого IP, попробуйте позже',
		})
	},
})

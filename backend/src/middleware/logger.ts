import { NextFunction, Request, Response } from 'express'
import winston from 'winston'

export const logger = winston.createLogger({
	level: 'info',
	format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
	transports: [
		new winston.transports.File({ filename: 'error.log', level: 'error' }),
		new winston.transports.File({ filename: 'combined.log' }),
		new winston.transports.Console({
			format: winston.format.simple(),
		}),
	],
})

export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
	const start = Date.now()

	res.on('finish', () => {
		const duration = Date.now() - start
		logger.info('Запрос выполнен', {
			method: req.method,
			path: req.path,
			status: res.statusCode,
			duration: `${duration}ms`,
			ip: req.ip,
			userAgent: req.get('User-Agent'),
		})
	})

	next()
}

export const errorHandler = (error: Error, req: Request, res: Response, next: NextFunction) => {
	logger.error('Необработанная ошибка', {
		error: error.message,
		stack: error.stack,
		path: req.path,
		method: req.method,
	})

	res.status(500).json({
		error: process.env.NODE_ENV === 'production' ? 'Внутренняя ошибка сервера' : error.message,
	})
}

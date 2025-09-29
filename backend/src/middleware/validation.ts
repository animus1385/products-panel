import { NextFunction, Request, Response } from 'express'
import { body, param, validationResult } from 'express-validator'

export const validateOrder = [
	body('customerId').isLength({ min: 1 }).withMessage('ID клиента обязателен'),
	body('items').isArray({ min: 1 }).withMessage('Заказ должен содержать минимум один товар'),
	body('items.*.productId').isLength({ min: 1 }).withMessage('ID товара обязателен'),
	body('items.*.qty').isInt({ min: 1 }).withMessage('Количество должно быть минимум 1'),
	body('items.*.price').isFloat({ min: 0.01 }).withMessage('Цена должна быть больше 0'),

	(req: Request, res: Response, next: NextFunction) => {
		const errors = validationResult(req)
		if (!errors.isEmpty()) {
			return res.status(400).json({
				error: 'Ошибка валидации',
				details: errors.array(),
			})
		}
		next()
	},
]

export const validateOrderId = [
	param('id').isLength({ min: 1 }).withMessage('ID заказа обязателен'),

	(req: Request, res: Response, next: NextFunction) => {
		const errors = validationResult(req)
		if (!errors.isEmpty()) {
			return res.status(400).json({
				error: 'Неверный ID заказа',
				details: errors.array(),
			})
		}
		next()
	},
]

export const validateAuth = [
	body('email').isEmail().normalizeEmail().withMessage('Валидный email обязателен'),
	body('password')
		.isLength({ min: 6 })
		.withMessage('Пароль должен содержать минимум 6 символов')
		.matches(/(?=.*[a-z])/)
		.withMessage('Пароль должен содержать минимум одну строчную букву')
		.matches(/(?=.*\d)/)
		.withMessage('Пароль должен содержать минимум одну цифру'),

	(req: Request, res: Response, next: NextFunction) => {
		const errors = validationResult(req)
		if (!errors.isEmpty()) {
			return res.status(400).json({
				error: 'Validation failed',
				details: errors.array(),
			})
		}
		next()
	},
]

export const validateChangePassword = [
	body('currentPassword').notEmpty().withMessage('Current password is required'),
	body('newPassword')
		.isLength({ min: 6 })
		.withMessage('New password must be at least 6 characters')
		.matches(/(?=.*[a-z])/)
		.withMessage('New password must contain at least one lowercase letter')
		.matches(/(?=.*\d)/)
		.withMessage('New password must contain at least one number'),

	(req: Request, res: Response, next: NextFunction) => {
		const errors = validationResult(req)
		if (!errors.isEmpty()) {
			return res.status(400).json({
				error: 'Validation failed',
				details: errors.array(),
			})
		}
		next()
	},
]

export const validateUpdateOrder = [
	body('items').isArray({ min: 1 }).withMessage('Order must contain at least one item'),
	body('items.*.productId').notEmpty().withMessage('Valid productId is required'),
	body('items.*.qty').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
	body('items.*.price').isFloat({ min: 0.01 }).withMessage('Price must be greater than 0'),

	(req: Request, res: Response, next: NextFunction) => {
		const errors = validationResult(req)
		if (!errors.isEmpty()) {
			return res.status(400).json({
				error: 'Validation failed',
				details: errors.array(),
			})
		}
		next()
	},
]

export const validateCustomerId = [
	param('customerId').notEmpty().withMessage('Valid customer ID is required'),

	(req: Request, res: Response, next: NextFunction) => {
		const errors = validationResult(req)
		if (!errors.isEmpty()) {
			return res.status(400).json({
				error: 'Invalid customer ID',
				details: errors.array(),
			})
		}
		next()
	},
]

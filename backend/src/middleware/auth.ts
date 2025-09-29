import { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthRequest extends Request {
	user?: { id: string; email: string }
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
	const token = req.header('Authorization')?.replace('Bearer ', '')

	if (!token) {
		return res.status(401).json({ error: 'Доступ запрещен' })
	}

	try {
		const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string; email: string }
		req.user = decoded
		next()
	} catch (error) {
		res.status(400).json({ error: 'Неверный токен' })
	}
}

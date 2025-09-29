import { PrismaClient } from '@prisma/client'
import { logger } from '../middleware/logger'

declare global {
	var __prisma: PrismaClient | undefined
}

// PrismaClient is attached to the `global` object in development to prevent
// exhausting your database connection limit.
export const prisma =
	global.__prisma ||
	new PrismaClient({
		log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
	})

if (process.env.NODE_ENV !== 'production') {
	global.__prisma = prisma
}

export const connectDB = async () => {
	try {
		await prisma.$connect()
		logger.info('База данных подключена успешно')
	} catch (error) {
		logger.error('Не удалось подключиться к базе данных:', error)
		throw error
	}
}

export const disconnectDB = async () => {
	try {
		await prisma.$disconnect()
		logger.info('База данных отключена успешно')
	} catch (error) {
		logger.error('Ошибка отключения от базы данных:', error)
		throw error
	}
}

import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import morgan from 'morgan'

// Импорт Swagger
import { specs, swaggerUi } from './config/swagger'

// Импорт маршрутов
import analyticsRoutes from './routes/analytics'
import authRoutes from './routes/auth'
import customerRoutes from './routes/customers'
import orderRoutes from './routes/orders'
import productRoutes from './routes/products'

// Импорт middleware
import { errorHandler } from './middleware/errorHandler'
import { logger } from './middleware/logger'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

// Middleware безопасности
app.use(helmet())

// CORS настройки
app.use(
	cors({
		origin: process.env.FRONTEND_URL || 'http://localhost:5173',
		credentials: true,
	}),
)

// Rate limiting - увеличены лимиты для разработки
if (process.env.NODE_ENV !== 'production') {
	// В режиме разработки используем более мягкие лимиты
	const limiter = rateLimit({
		windowMs: 15 * 60 * 1000, // 15 минут
		max: 10000, // максимум 10000 запросов с одного IP для разработки
		message: 'Слишком много запросов с этого IP, попробуйте позже',
		skipSuccessfulRequests: true, // не считать успешные запросы
	})
	app.use('/api/', limiter)
} else {
	// В продакшене используем строгие лимиты
	const limiter = rateLimit({
		windowMs: 15 * 60 * 1000, // 15 минут
		max: 100, // максимум 100 запросов с одного IP
		message: 'Слишком много запросов с этого IP, попробуйте позже',
		skipSuccessfulRequests: true,
	})
	app.use('/api/', limiter)
}

// Логирование
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }))

// Парсинг JSON
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Health check endpoint
app.get('/health', (req, res) => {
	res.status(200).json({
		status: 'OK',
		timestamp: new Date().toISOString(),
		uptime: process.uptime(),
		environment: process.env.NODE_ENV || 'development',
	})
})

// Swagger UI
app.use(
	'/api-docs',
	swaggerUi.serve,
	swaggerUi.setup(specs, {
		explorer: true,
		customCss: '.swagger-ui .topbar { display: none }',
		customSiteTitle: 'API Управления Заказами - Документация',
	}),
)

// Маршруты API
app.use('/api/auth', authRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/products', productRoutes)
app.use('/api/customers', customerRoutes)

// Endpoint документации API
app.get('/api', (req, res) => {
	res.json({
		message: 'API Управления Заказами',
		version: '1.0.0',
		endpoints: {
			auth: {
				'POST /api/auth/register': 'Регистрация нового пользователя',
				'POST /api/auth/login': 'Вход в систему',
				'GET /api/auth/profile': 'Получить профиль пользователя (защищено)',
				'PUT /api/auth/profile': 'Обновить профиль пользователя (защищено)',
				'POST /api/auth/change-password': 'Изменить пароль (защищено)',
				'POST /api/auth/refresh-token': 'Обновить JWT токен (защищено)',
			},
			orders: {
				'POST /api/orders': 'Создать новый заказ (защищено)',
				'GET /api/orders': 'Получить список заказов (защищено)',
				'GET /api/orders/recent': 'Получить последние заказы (защищено)',
				'GET /api/orders/:id': 'Получить заказ по ID (защищено)',
				'PUT /api/orders/:id': 'Обновить заказ (защищено)',
				'DELETE /api/orders/:id': 'Удалить заказ (защищено)',
			},
			analytics: {
				'GET /api/analytics/weekly': 'Получить недельную аналитику (защищено)',
				'GET /api/analytics/monthly': 'Получить месячную аналитику (защищено)',
				'GET /api/analytics/customer/:customerId': 'Получить аналитику клиента (защищено)',
				'GET /api/analytics/orders/date-range': 'Получить заказы по диапазону дат (защищено)',
				'GET /api/analytics/top-products': 'Получить топ товары (защищено)',
				'GET /api/analytics/revenue-by-period': 'Получить доходы по периоду (защищено)',
			},
			products: {
				'GET /api/products': 'Получить список товаров (защищено)',
				'GET /api/products/categories': 'Получить категории товаров (защищено)',
				'GET /api/products/:id': 'Получить товар по ID (защищено)',
			},
			customers: {
				'GET /api/customers': 'Получить список клиентов (защищено)',
				'GET /api/customers/:id': 'Получить клиента по ID (защищено)',
			},
		},
	})
})

// Обработка 404
app.use('*', (req, res) => {
	res.status(404).json({
		error: 'Маршрут не найден',
		path: req.originalUrl,
		method: req.method,
	})
})

// Обработка ошибок
app.use(errorHandler)

// Запуск сервера
app.listen(PORT, () => {
	logger.info(`🚀 Сервер запущен на порту ${PORT}`)
	logger.info(`📊 API доступно по адресу: http://localhost:${PORT}/api`)
	logger.info(`🏥 Health check: http://localhost:${PORT}/health`)
})

export default app

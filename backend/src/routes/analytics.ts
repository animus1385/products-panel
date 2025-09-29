import { Router } from 'express'
import {
	getCustomerAnalytics,
	getMonthlyAnalytics,
	getOrdersByDateRange,
	getRevenueByPeriod,
	getTopProducts,
	getWeeklyAnalytics,
} from '../controllers/analytics'
import { authMiddleware } from '../middleware/auth'
import { validateCustomerId } from '../middleware/validation'

const router = Router()

router.use(authMiddleware)

/**
 * @swagger
 * /api/analytics/weekly:
 *   get:
 *     summary: Получить недельную аналитику
 *     tags: [Аналитика]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Недельная аналитика
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalOrders:
 *                   type: integer
 *                   description: Общее количество заказов за неделю
 *                 totalRevenue:
 *                   type: number
 *                   format: float
 *                   description: Общая выручка за неделю
 *                 averageOrderValue:
 *                   type: number
 *                   format: float
 *                   description: Средний чек заказа
 *                 ordersByDay:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       date:
 *                         type: string
 *                         format: date
 *                       orders:
 *                         type: integer
 *                       revenue:
 *                         type: number
 *                         format: float
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/weekly', getWeeklyAnalytics)

/**
 * @swagger
 * /api/analytics/monthly:
 *   get:
 *     summary: Получить месячную аналитику
 *     tags: [Аналитика]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Месячная аналитика
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalOrders:
 *                   type: integer
 *                   description: Общее количество заказов за месяц
 *                 totalRevenue:
 *                   type: number
 *                   format: float
 *                   description: Общая выручка за месяц
 *                 averageOrderValue:
 *                   type: number
 *                   format: float
 *                   description: Средний чек заказа
 *                 ordersByWeek:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       week:
 *                         type: string
 *                       orders:
 *                         type: integer
 *                       revenue:
 *                         type: number
 *                         format: float
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/monthly', getMonthlyAnalytics)

/**
 * @swagger
 * /api/analytics/customer/{customerId}:
 *   get:
 *     summary: Получить аналитику по конкретному клиенту
 *     tags: [Аналитика]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: customerId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Уникальный идентификатор клиента
 *     responses:
 *       200:
 *         description: Аналитика клиента
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 customerId:
 *                   type: string
 *                   format: uuid
 *                 totalOrders:
 *                   type: integer
 *                   description: Общее количество заказов клиента
 *                 totalSpent:
 *                   type: number
 *                   format: float
 *                   description: Общая сумма потраченная клиентом
 *                 averageOrderValue:
 *                   type: number
 *                   format: float
 *                   description: Средний чек заказа клиента
 *                 lastOrderDate:
 *                   type: string
 *                   format: date-time
 *                   description: Дата последнего заказа
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/customer/:customerId', validateCustomerId, getCustomerAnalytics)

/**
 * @swagger
 * /api/analytics/orders/date-range:
 *   get:
 *     summary: Получить заказы за определенный период
 *     tags: [Аналитика]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: Начальная дата периода (YYYY-MM-DD)
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: Конечная дата периода (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Заказы за указанный период
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
 *                 totalOrders:
 *                   type: integer
 *                 totalRevenue:
 *                   type: number
 *                   format: float
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/orders/date-range', getOrdersByDateRange)

/**
 * @swagger
 * /api/analytics/top-products:
 *   get:
 *     summary: Получить топ товаров по продажам
 *     tags: [Аналитика]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Количество товаров в топе
 *     responses:
 *       200:
 *         description: Топ товаров по продажам
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 products:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       productId:
 *                         type: string
 *                         format: uuid
 *                       productName:
 *                         type: string
 *                       totalSold:
 *                         type: integer
 *                         description: Общее количество проданных единиц
 *                       totalRevenue:
 *                         type: number
 *                         format: float
 *                         description: Общая выручка от товара
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/top-products', getTopProducts)

/**
 * @swagger
 * /api/analytics/revenue-by-period:
 *   get:
 *     summary: Получить выручку по периодам
 *     tags: [Аналитика]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [daily, weekly, monthly, yearly]
 *           default: monthly
 *         description: Период группировки данных
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Начальная дата (опционально)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Конечная дата (опционально)
 *     responses:
 *       200:
 *         description: Выручка по периодам
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 revenueData:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       period:
 *                         type: string
 *                         description: Период (дата или название)
 *                       revenue:
 *                         type: number
 *                         format: float
 *                       orders:
 *                         type: integer
 *                 totalRevenue:
 *                   type: number
 *                   format: float
 *                 averageRevenue:
 *                   type: number
 *                   format: float
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/revenue-by-period', getRevenueByPeriod)

export default router

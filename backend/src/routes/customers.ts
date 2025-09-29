import express from 'express'
import { getCustomer, getCustomers } from '../controllers/customers'
import { authMiddleware } from '../middleware/auth'

const router = express.Router()

// Все маршруты требуют авторизации
router.use(authMiddleware)

/**
 * @swagger
 * /api/customers:
 *   get:
 *     summary: Получить список всех клиентов
 *     tags: [Клиенты]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Номер страницы
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Количество клиентов на странице
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Поиск по имени или email клиента
 *     responses:
 *       200:
 *         description: Список клиентов
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 customers:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/User'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/', getCustomers)

/**
 * @swagger
 * /api/customers/{id}:
 *   get:
 *     summary: Получить клиента по ID
 *     tags: [Клиенты]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Уникальный идентификатор клиента
 *     responses:
 *       200:
 *         description: Данные клиента
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 customer:
 *                   $ref: '#/components/schemas/User'
 *                 orderStats:
 *                   type: object
 *                   properties:
 *                     totalOrders:
 *                       type: integer
 *                       description: Общее количество заказов
 *                     totalSpent:
 *                       type: number
 *                       format: float
 *                       description: Общая сумма потраченная клиентом
 *                     lastOrderDate:
 *                       type: string
 *                       format: date-time
 *                       description: Дата последнего заказа
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/:id', getCustomer)

export default router

import { Router } from 'express'
import { createOrder, deleteOrder, getOrder, getOrders, getRecentOrders, updateOrder } from '../controllers/orders'
import { authMiddleware } from '../middleware/auth'
import { validateOrder, validateOrderId, validateUpdateOrder } from '../middleware/validation'

const router = Router()

router.use(authMiddleware)

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Получить список всех заказов с пагинацией
 *     tags: [Заказы]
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
 *         description: Количество заказов на странице
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, processing, shipped, delivered, cancelled]
 *         description: Фильтр по статусу заказа
 *       - in: query
 *         name: customerId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Фильтр по ID клиента
 *     responses:
 *       200:
 *         description: Список заказов
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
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
router.get('/', getOrders)

/**
 * @swagger
 * /api/orders/recent:
 *   get:
 *     summary: Получить последние заказы
 *     tags: [Заказы]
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
 *         description: Количество последних заказов
 *     responses:
 *       200:
 *         description: Последние заказы
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/recent', getRecentOrders)

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Создать новый заказ
 *     tags: [Заказы]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               customerId:
 *                 type: string
 *                 format: uuid
 *                 description: ID клиента
 *               productId:
 *                 type: string
 *                 format: uuid
 *                 description: ID товара
 *               quantity:
 *                 type: integer
 *                 minimum: 1
 *                 description: Количество товара
 *               price:
 *                 type: number
 *                 format: float
 *                 description: Цена за единицу товара
 *             required:
 *               - customerId
 *               - productId
 *               - quantity
 *               - price
 *           example:
 *             customerId: "123e4567-e89b-12d3-a456-426614174000"
 *             productId: "123e4567-e89b-12d3-a456-426614174001"
 *             quantity: 2
 *             price: 1500.00
 *     responses:
 *       201:
 *         description: Заказ успешно создан
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Order'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post('/', validateOrder, createOrder)

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: Получить заказ по ID
 *     tags: [Заказы]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Уникальный идентификатор заказа
 *     responses:
 *       200:
 *         description: Данные заказа
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Order'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/:id', validateOrderId, getOrder)

/**
 * @swagger
 * /api/orders/{id}:
 *   put:
 *     summary: Обновить заказ
 *     tags: [Заказы]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Уникальный идентификатор заказа
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               quantity:
 *                 type: integer
 *                 minimum: 1
 *                 description: Количество товара
 *               price:
 *                 type: number
 *                 format: float
 *                 description: Цена за единицу товара
 *               status:
 *                 type: string
 *                 enum: [pending, processing, shipped, delivered, cancelled]
 *                 description: Статус заказа
 *           example:
 *             quantity: 3
 *             price: 1800.00
 *             status: "processing"
 *     responses:
 *       200:
 *         description: Заказ успешно обновлен
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Order'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.put('/:id', validateOrderId, validateUpdateOrder, updateOrder)

/**
 * @swagger
 * /api/orders/{id}:
 *   delete:
 *     summary: Удалить заказ
 *     tags: [Заказы]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Уникальный идентификатор заказа
 *     responses:
 *       200:
 *         description: Заказ успешно удален
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessMessage'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.delete('/:id', validateOrderId, deleteOrder)

export default router

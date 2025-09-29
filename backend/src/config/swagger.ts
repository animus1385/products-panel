import swaggerJsdoc from 'swagger-jsdoc'
import swaggerUi from 'swagger-ui-express'

const options = {
	definition: {
		openapi: '3.0.0',
		info: {
			title: 'API Управления Заказами',
			version: '1.0.0',
			description: 'API для управления заказами, клиентами, товарами и аналитикой',
			contact: {
				name: 'Разработчик',
				email: 'developer@example.com',
			},
		},
		servers: [
			{
				url: 'http://localhost:3000',
				description: 'Сервер разработки',
			},
		],
		components: {
			securitySchemes: {
				bearerAuth: {
					type: 'http',
					scheme: 'bearer',
					bearerFormat: 'JWT',
				},
			},
			schemas: {
				User: {
					type: 'object',
					properties: {
						id: {
							type: 'string',
							description: 'Уникальный идентификатор пользователя',
						},
						email: {
							type: 'string',
							format: 'email',
							description: 'Email пользователя',
						},
						firstName: {
							type: 'string',
							description: 'Имя пользователя',
						},
						lastName: {
							type: 'string',
							description: 'Фамилия пользователя',
						},
						phone: {
							type: 'string',
							description: 'Телефон пользователя',
						},
						street: {
							type: 'string',
							description: 'Улица',
						},
						city: {
							type: 'string',
							description: 'Город',
						},
						postalCode: {
							type: 'string',
							description: 'Почтовый индекс',
						},
						country: {
							type: 'string',
							description: 'Страна',
						},
						createdAt: {
							type: 'string',
							format: 'date-time',
							description: 'Дата создания',
						},
						updatedAt: {
							type: 'string',
							format: 'date-time',
							description: 'Дата обновления',
						},
					},
				},
				Product: {
					type: 'object',
					properties: {
						id: {
							type: 'string',
							description: 'Уникальный идентификатор товара',
						},
						name: {
							type: 'string',
							description: 'Название товара',
						},
						description: {
							type: 'string',
							description: 'Описание товара',
						},
						price: {
							type: 'number',
							format: 'float',
							description: 'Цена товара',
						},
						category: {
							type: 'string',
							description: 'Категория товара',
						},
						isActive: {
							type: 'boolean',
							description: 'Активен ли товар',
						},
						createdAt: {
							type: 'string',
							format: 'date-time',
							description: 'Дата создания',
						},
						updatedAt: {
							type: 'string',
							format: 'date-time',
							description: 'Дата обновления',
						},
					},
				},
				Order: {
					type: 'object',
					properties: {
						id: {
							type: 'string',
							description: 'Уникальный идентификатор заказа',
						},
						customerId: {
							type: 'string',
							description: 'ID клиента',
						},
						items: {
							type: 'array',
							items: {
								$ref: '#/components/schemas/OrderItem',
							},
							description: 'Товары в заказе',
						},
						totalAmount: {
							type: 'number',
							format: 'float',
							description: 'Общая сумма заказа',
						},
						status: {
							type: 'string',
							enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
							description: 'Статус заказа',
						},
						createdAt: {
							type: 'string',
							format: 'date-time',
							description: 'Дата создания',
						},
						updatedAt: {
							type: 'string',
							format: 'date-time',
							description: 'Дата обновления',
						},
					},
				},
				OrderItem: {
					type: 'object',
					properties: {
						id: {
							type: 'string',
							description: 'Уникальный идентификатор позиции заказа',
						},
						productId: {
							type: 'string',
							description: 'ID товара',
						},
						quantity: {
							type: 'integer',
							minimum: 1,
							description: 'Количество товара',
						},
						price: {
							type: 'number',
							format: 'float',
							description: 'Цена за единицу',
						},
						product: {
							$ref: '#/components/schemas/Product',
							description: 'Информация о товаре',
						},
					},
				},
				AuthRequest: {
					type: 'object',
					required: ['email', 'password'],
					properties: {
						email: {
							type: 'string',
							format: 'email',
							description: 'Email пользователя',
						},
						password: {
							type: 'string',
							minLength: 6,
							description: 'Пароль пользователя',
						},
					},
				},
				RegisterRequest: {
					type: 'object',
					required: ['email', 'password'],
					properties: {
						email: {
							type: 'string',
							format: 'email',
							description: 'Email пользователя',
						},
						password: {
							type: 'string',
							minLength: 6,
							description: 'Пароль пользователя',
						},
						firstName: {
							type: 'string',
							description: 'Имя пользователя',
						},
						lastName: {
							type: 'string',
							description: 'Фамилия пользователя',
						},
						phone: {
							type: 'string',
							description: 'Телефон пользователя',
						},
						street: {
							type: 'string',
							description: 'Улица',
						},
						city: {
							type: 'string',
							description: 'Город',
						},
						postalCode: {
							type: 'string',
							description: 'Почтовый индекс',
						},
						country: {
							type: 'string',
							description: 'Страна',
						},
					},
				},
				AuthResponse: {
					type: 'object',
					properties: {
						token: {
							type: 'string',
							description: 'JWT токен',
						},
						user: {
							$ref: '#/components/schemas/User',
							description: 'Информация о пользователе',
						},
					},
				},
				Error: {
					type: 'object',
					properties: {
						error: {
							type: 'string',
							description: 'Тип ошибки',
						},
						message: {
							type: 'string',
							description: 'Сообщение об ошибке',
						},
						details: {
							type: 'string',
							description: 'Детали ошибки',
						},
					},
				},
			},
		},
		security: [
			{
				bearerAuth: [],
			},
		],
	},
	apis: ['./src/routes/*.ts'], // Путь к файлам с маршрутами
}

const specs = swaggerJsdoc(options)

export { specs, swaggerUi }

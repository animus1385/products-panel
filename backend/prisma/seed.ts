import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
	console.log('Начинаем заполнение базы данных...')

	// Создание тестовых пользователей
	const hashedPassword = await bcrypt.hash('password123', 12)

	const user1 = await prisma.user.upsert({
		where: { email: 'admin@example.com' },
		update: {},
		create: {
			email: 'admin@example.com',
			passwordHash: hashedPassword,
			firstName: 'Администратор',
			lastName: 'Системы',
			phone: '+7 (999) 123-45-67',
			street: 'ул. Ленина, д. 1',
			city: 'Москва',
			postalCode: '101000',
			country: 'Россия',
		},
	})

	const user2 = await prisma.user.upsert({
		where: { email: 'user@example.com' },
		update: {},
		create: {
			email: 'user@example.com',
			passwordHash: hashedPassword,
			firstName: 'Иван',
			lastName: 'Петров',
			phone: '+7 (999) 234-56-78',
			street: 'пр. Мира, д. 15, кв. 42',
			city: 'Санкт-Петербург',
			postalCode: '190000',
			country: 'Россия',
		},
	})

	const user3 = await prisma.user.upsert({
		where: { email: 'manager@example.com' },
		update: {},
		create: {
			email: 'manager@example.com',
			passwordHash: hashedPassword,
			firstName: 'Мария',
			lastName: 'Сидорова',
			phone: '+7 (999) 345-67-89',
			street: 'ул. Пушкина, д. 8',
			city: 'Казань',
			postalCode: '420000',
			country: 'Россия',
		},
	})

	console.log('Созданы пользователи:', { user1, user2, user3 })

	// Создание справочника товаров
	const products = await Promise.all([
		prisma.product.upsert({
			where: { id: 'prod-laptop-001' },
			update: {},
			create: {
				id: 'prod-laptop-001',
				name: 'Ноутбук Dell XPS 13',
				description: 'Ультрабук с процессором Intel i7, 16GB RAM, 512GB SSD',
				price: 89999.99,
				category: 'Компьютеры',
				isActive: true,
			},
		}),
		prisma.product.upsert({
			where: { id: 'prod-mouse-001' },
			update: {},
			create: {
				id: 'prod-mouse-001',
				name: 'Мышь Logitech MX Master 3',
				description: 'Беспроводная мышь с эргономичным дизайном',
				price: 7999.99,
				category: 'Периферия',
				isActive: true,
			},
		}),
		prisma.product.upsert({
			where: { id: 'prod-keyboard-001' },
			update: {},
			create: {
				id: 'prod-keyboard-001',
				name: 'Клавиатура Keychron K2',
				description: 'Механическая клавиатура с подсветкой',
				price: 12999.99,
				category: 'Периферия',
				isActive: true,
			},
		}),
		prisma.product.upsert({
			where: { id: 'prod-monitor-001' },
			update: {},
			create: {
				id: 'prod-monitor-001',
				name: 'Монитор Samsung 27" 4K',
				description: '4K монитор с HDR поддержкой',
				price: 45999.99,
				category: 'Мониторы',
				isActive: true,
			},
		}),
		prisma.product.upsert({
			where: { id: 'prod-headphones-001' },
			update: {},
			create: {
				id: 'prod-headphones-001',
				name: 'Наушники Sony WH-1000XM4',
				description: 'Беспроводные наушники с шумоподавлением',
				price: 29999.99,
				category: 'Аудио',
				isActive: true,
			},
		}),
		prisma.product.upsert({
			where: { id: 'prod-tablet-001' },
			update: {},
			create: {
				id: 'prod-tablet-001',
				name: 'Планшет iPad Pro 12.9"',
				description: 'Планшет с дисплеем Liquid Retina XDR',
				price: 129999.99,
				category: 'Планшеты',
				isActive: true,
			},
		}),
	])

	console.log('Созданы товары:', products.length)

	// Создание тестовых заказов
	const order1 = await prisma.order.create({
		data: {
			customerId: user1.id,
			totalAmount: 150.5,
			isBigOrder: false,
			items: {
				create: [
					{
						productId: 'prod-mouse-001',
						qty: 2,
						price: 7999.99,
					},
					{
						productId: 'prod-keyboard-001',
						qty: 1,
						price: 12999.99,
					},
				],
			},
		},
		include: {
			items: true,
		},
	})

	const order2 = await prisma.order.create({
		data: {
			customerId: user2.id,
			totalAmount: 15000.0,
			isBigOrder: true,
			items: {
				create: [
					{
						productId: 'prod-laptop-001',
						qty: 1,
						price: 89999.99,
					},
					{
						productId: 'prod-monitor-001',
						qty: 1,
						price: 45999.99,
					},
				],
			},
		},
		include: {
			items: true,
		},
	})

	console.log('Созданы заказы:', { order1, order2 })

	console.log('Заполнение базы данных завершено.')
}

main()
	.then(async () => {
		await prisma.$disconnect()
	})
	.catch(async e => {
		console.error(e)
		await prisma.$disconnect()
		process.exit(1)
	})

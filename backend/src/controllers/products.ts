import { Response } from 'express'
import { prisma } from '../config/database'
import { AuthRequest } from '../middleware/auth'
import { logger } from '../middleware/logger'
import { ProductModel } from '../models/Product'

const productModel = new ProductModel(prisma)

export const getProducts = async (req: AuthRequest, res: Response) => {
	try {
		const page = parseInt(req.query.page as string) || 1
		const limit = parseInt(req.query.limit as string) || 50
		const category = req.query.category as string
		const isActive = req.query.isActive === 'true' ? true : req.query.isActive === 'false' ? false : undefined

		const products = await productModel.findMany(page, limit, category, isActive)
		const totalCount = await productModel.count(category, isActive)

		logger.info('Список товаров успешно получен', {
			page,
			limit,
			category,
			isActive,
			productsCount: products.length,
			totalCount,
			userId: req.user?.id,
		})

		res.json(products)
	} catch (error) {
		logger.error('Ошибка получения списка товаров', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			userId: req.user?.id,
		})
		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const getProduct = async (req: AuthRequest, res: Response) => {
	try {
		const { id } = req.params
		const product = await productModel.findById(id)

		if (!product) {
			logger.warn('Товар не найден', { productId: id, userId: req.user?.id })
			return res.status(404).json({ error: 'Товар не найден' })
		}

		logger.info('Товар успешно получен', { productId: id, userId: req.user?.id })
		res.json(product)
	} catch (error) {
		logger.error('Ошибка получения товара', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			productId: req.params.id,
			userId: req.user?.id,
		})
		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const createProduct = async (req: AuthRequest, res: Response) => {
	try {
		const { name, description, price, category, stock, sku, imageUrl, isActive } = req.body

		if (!name || !price) {
			return res.status(400).json({ error: 'Название и цена товара обязательны' })
		}

		if (price < 0) {
			return res.status(400).json({ error: 'Цена не может быть отрицательной' })
		}

		const productData = {
			name,
			description: description || undefined,
			price: parseFloat(price),
			category: category || undefined,
			stock: stock ? parseInt(stock) : undefined,
			sku: sku || undefined,
			imageUrl: imageUrl || undefined,
			isActive: isActive !== false,
		}

		const product = await productModel.create(productData)

		logger.info('Товар успешно создан', {
			productId: product.id,
			name: product.name,
			price: product.price,
			userId: req.user?.id,
		})

		res.status(201).json(product)
	} catch (error) {
		logger.error('Ошибка создания товара', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			userId: req.user?.id,
		})
		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const updateProduct = async (req: AuthRequest, res: Response) => {
	try {
		const { id } = req.params
		const { name, description, price, category, stock, sku, imageUrl, isActive } = req.body

		const existingProduct = await productModel.findById(id)
		if (!existingProduct) {
			logger.warn('Товар не найден для обновления', { productId: id, userId: req.user?.id })
			return res.status(404).json({ error: 'Товар не найден' })
		}

		if (price !== undefined && price < 0) {
			return res.status(400).json({ error: 'Цена не может быть отрицательной' })
		}

		const updateData: any = {}
		if (name !== undefined) updateData.name = name
		if (description !== undefined) updateData.description = description || undefined
		if (price !== undefined) updateData.price = parseFloat(price)
		if (category !== undefined) updateData.category = category || undefined
		if (stock !== undefined) updateData.stock = stock ? parseInt(stock) : undefined
		if (sku !== undefined) updateData.sku = sku || undefined
		if (imageUrl !== undefined) updateData.imageUrl = imageUrl || undefined
		if (isActive !== undefined) updateData.isActive = isActive

		const product = await productModel.update(id, updateData)

		logger.info('Товар успешно обновлен', {
			productId: id,
			name: product.name,
			price: product.price,
			userId: req.user?.id,
		})

		res.json(product)
	} catch (error) {
		logger.error('Ошибка обновления товара', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			productId: req.params.id,
			userId: req.user?.id,
		})
		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const deleteProduct = async (req: AuthRequest, res: Response) => {
	try {
		const { id } = req.params

		const existingProduct = await productModel.findById(id)
		if (!existingProduct) {
			logger.warn('Товар не найден для удаления', { productId: id, userId: req.user?.id })
			return res.status(404).json({ error: 'Товар не найден' })
		}

		await productModel.delete(id)

		logger.info('Товар успешно удален', {
			productId: id,
			name: existingProduct.name,
			userId: req.user?.id,
		})

		res.status(204).send()
	} catch (error) {
		logger.error('Ошибка удаления товара', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			productId: req.params.id,
			userId: req.user?.id,
		})
		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

export const getProductCategories = async (req: AuthRequest, res: Response) => {
	try {
		const categories = await productModel.getCategories()

		logger.info('Категории товаров успешно получены', {
			categoriesCount: categories.length,
			userId: req.user?.id,
		})

		res.json({ categories })
	} catch (error) {
		logger.error('Ошибка получения категорий товаров', {
			error: error instanceof Error ? error.message : 'Неизвестная ошибка',
			userId: req.user?.id,
		})
		res.status(500).json({ error: 'Внутренняя ошибка сервера' })
	}
}

import { PrismaClient } from '@prisma/client'
import { Decimal } from '@prisma/client/runtime/library'

export interface Product {
	id: string
	name: string
	description: string | null
	price: Decimal
	category: string | null
	stock: number | null
	sku: string | null
	imageUrl: string | null
	isActive: boolean
	createdAt: Date
	updatedAt: Date
}

export interface ProductCreateInput {
	name: string
	description?: string
	price: number
	category?: string
	stock?: number
	sku?: string
	imageUrl?: string
	isActive?: boolean
}

export interface ProductUpdateInput {
	name?: string
	description?: string
	price?: number
	category?: string
	stock?: number
	sku?: string
	imageUrl?: string
	isActive?: boolean
}

export class ProductModel {
	constructor(private prisma: PrismaClient) {}

	async create(data: ProductCreateInput): Promise<Product> {
		return this.prisma.product.create({
			data: {
				name: data.name,
				description: data.description,
				price: new Decimal(data.price),
				category: data.category,
				stock: data.stock,
				sku: data.sku,
				imageUrl: data.imageUrl,
				isActive: data.isActive ?? true,
			},
		})
	}

	async findById(id: string): Promise<Product | null> {
		return this.prisma.product.findUnique({
			where: { id },
		})
	}

	async findMany(page: number = 1, limit: number = 10, category?: string, isActive?: boolean): Promise<Product[]> {
		const skip = (page - 1) * limit

		return this.prisma.product.findMany({
			where: {
				...(category && { category }),
				...(isActive !== undefined && { isActive }),
			},
			skip,
			take: limit,
			orderBy: { name: 'asc' },
		})
	}

	async update(id: string, data: ProductUpdateInput): Promise<Product> {
		return this.prisma.product.update({
			where: { id },
			data: {
				...(data.name && { name: data.name }),
				...(data.description !== undefined && { description: data.description }),
				...(data.price && { price: new Decimal(data.price) }),
				...(data.category !== undefined && { category: data.category }),
				...(data.stock !== undefined && { stock: data.stock }),
				...(data.sku !== undefined && { sku: data.sku }),
				...(data.imageUrl !== undefined && { imageUrl: data.imageUrl }),
				...(data.isActive !== undefined && { isActive: data.isActive }),
			},
		})
	}

	async delete(id: string): Promise<Product> {
		return this.prisma.product.delete({
			where: { id },
		})
	}

	async count(category?: string, isActive?: boolean): Promise<number> {
		return this.prisma.product.count({
			where: {
				...(category && { category }),
				...(isActive !== undefined && { isActive }),
			},
		})
	}

	async getCategories(): Promise<string[]> {
		const categories = await this.prisma.product.findMany({
			select: { category: true },
			distinct: ['category'],
			where: {
				category: { not: null },
			},
		})

		return categories.map(c => c.category!).filter(Boolean)
	}
}

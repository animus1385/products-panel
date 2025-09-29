import { productService } from '@/services/api'
import { useProductsStore } from '@/stores/productsStore'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем productService
vi.mock('@/services/api', () => ({
	productService: {
		getProducts: vi.fn(),
		getProduct: vi.fn(),
		getCategories: vi.fn(),
	},
}))

describe('ProductsStore', () => {
	let productsStore: any

	beforeEach(() => {
		setActivePinia(createPinia())
		productsStore = useProductsStore()
		vi.clearAllMocks()
	})

	describe('initial state', () => {
		it('должен иметь начальное состояние', () => {
			expect(productsStore.products).toEqual([])
			expect(productsStore.loading).toBe(false)
			expect(productsStore.error).toBeNull()
		})
	})

	describe('computed properties', () => {
		beforeEach(() => {
			productsStore.products = [
				{
					id: 'product-1',
					name: 'Товар 1',
					price: 1000,
					category: 'Электроника',
					isActive: true,
				},
				{
					id: 'product-2',
					name: 'Товар 2',
					price: 2000,
					category: 'Одежда',
					isActive: false,
				},
				{
					id: 'product-3',
					name: 'Товар 3',
					price: 1500,
					category: 'Электроника',
					isActive: true,
				},
			]
		})

		describe('activeProducts', () => {
			it('должен возвращать только активные товары', () => {
				const activeProducts = productsStore.activeProducts
				expect(activeProducts).toHaveLength(2)
				expect(activeProducts.every(product => product.isActive)).toBe(true)
			})
		})

		describe('categories', () => {
			it('должен возвращать уникальные категории отсортированные по алфавиту', () => {
				const categories = productsStore.categories
				expect(categories).toEqual(['Одежда', 'Электроника'])
			})

			it('должен возвращать пустой массив если нет товаров', () => {
				productsStore.products = []
				const categories = productsStore.categories
				expect(categories).toEqual([])
			})
		})
	})

	describe('getProductById', () => {
		beforeEach(() => {
			productsStore.products = [
				{
					id: 'product-1',
					name: 'Товар 1',
					price: 1000,
					category: 'Электроника',
					isActive: true,
				},
				{
					id: 'product-2',
					name: 'Товар 2',
					price: 2000,
					category: 'Одежда',
					isActive: false,
				},
			]
		})

		it('должен найти товар по ID', () => {
			const product = productsStore.getProductById('product-1')
			expect(product).toEqual(productsStore.products[0])
		})

		it('должен вернуть undefined если товар не найден', () => {
			const product = productsStore.getProductById('nonexistent')
			expect(product).toBeUndefined()
		})
	})

	describe('getProductsByCategory', () => {
		beforeEach(() => {
			productsStore.products = [
				{
					id: 'product-1',
					name: 'Товар 1',
					price: 1000,
					category: 'Электроника',
					isActive: true,
				},
				{
					id: 'product-2',
					name: 'Товар 2',
					price: 2000,
					category: 'Одежда',
					isActive: false,
				},
				{
					id: 'product-3',
					name: 'Товар 3',
					price: 1500,
					category: 'Электроника',
					isActive: true,
				},
			]
		})

		it('должен найти товары по категории', () => {
			const electronics = productsStore.getProductsByCategory('Электроника')
			expect(electronics).toHaveLength(2)
			expect(electronics.every(product => product.category === 'Электроника')).toBe(true)
		})

		it('должен вернуть пустой массив если категория не найдена', () => {
			const books = productsStore.getProductsByCategory('Книги')
			expect(books).toEqual([])
		})

		it('должен быть чувствительным к регистру', () => {
			const electronics = productsStore.getProductsByCategory('электроника')
			expect(electronics).toEqual([])
		})
	})

	describe('loadProducts', () => {
		it('должен успешно загрузить товары', async () => {
			const mockResponse = {
				data: [
					{
						id: 'product-1',
						name: 'Товар 1',
						price: 1000,
						category: 'Электроника',
						isActive: true,
					},
					{
						id: 'product-2',
						name: 'Товар 2',
						price: 2000,
						category: 'Одежда',
						isActive: false,
					},
				],
				total: 2,
				page: 1,
				limit: 50,
			}

			productService.getProducts.mockResolvedValue(mockResponse)

			await productsStore.loadProducts()

			expect(productsStore.products).toEqual(mockResponse.data)
			expect(productsStore.loading).toBe(false)
			expect(productsStore.error).toBeNull()
		})

		it('должен обработать ошибку загрузки товаров', async () => {
			const mockError = new Error('Network Error')
			productService.getProducts.mockRejectedValue(mockError)

			await productsStore.loadProducts()

			expect(productsStore.error).toBe('Network Error')
			expect(productsStore.loading).toBe(false)
		})

		it('должен установить loading в true во время загрузки', async () => {
			productService.getProducts.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)))

			const loadPromise = productsStore.loadProducts()
			expect(productsStore.loading).toBe(true)

			await loadPromise
			expect(productsStore.loading).toBe(false)
		})

		it('должен обработать ошибку без сообщения', async () => {
			productService.getProducts.mockRejectedValue({})

			await productsStore.loadProducts()

			expect(productsStore.error).toBe('Ошибка загрузки товаров')
			expect(productsStore.loading).toBe(false)
		})
	})

	describe('refreshProducts', () => {
		it('должен обновить список товаров', async () => {
			const mockResponse = {
				data: [
					{
						id: 'product-1',
						name: 'Обновленный товар',
						price: 1500,
						category: 'Электроника',
						isActive: true,
					},
				],
				total: 1,
				page: 1,
				limit: 50,
			}

			productService.getProducts.mockResolvedValue(mockResponse)

			await productsStore.refreshProducts()

			expect(productService.getProducts).toHaveBeenCalled()
			expect(productsStore.products).toEqual(mockResponse.data)
		})
	})
})

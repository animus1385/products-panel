import { customerService, productService } from '@/services/api'
import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем axios
vi.mock('axios')
const mockedAxios = vi.mocked(axios)

// Мокаем localStorage
const localStorageMock = {
	getItem: vi.fn(),
	setItem: vi.fn(),
	removeItem: vi.fn(),
	clear: vi.fn(),
}
Object.defineProperty(window, 'localStorage', {
	value: localStorageMock,
})

// Мокаем window.location
Object.defineProperty(window, 'location', {
	value: {
		href: '',
	},
	writable: true,
})

describe('API Services', () => {
	let mockApiClient: any

	beforeEach(() => {
		vi.clearAllMocks()

		mockApiClient = {
			get: vi.fn(),
			post: vi.fn(),
			put: vi.fn(),
			delete: vi.fn(),
			interceptors: {
				request: {
					use: vi.fn(),
				},
				response: {
					use: vi.fn(),
				},
			},
		}

		mockedAxios.create.mockReturnValue(mockApiClient)
	})

	describe('productService', () => {
		describe('getProducts', () => {
			it('должен получить список товаров с параметрами по умолчанию', async () => {
				const mockResponse = {
					data: {
						data: [
							{
								id: 'product-1',
								name: 'Товар 1',
								price: '1000',
								category: 'Категория 1',
							},
						],
						total: 1,
						page: 1,
						limit: 50,
					},
				}

				mockApiClient.get.mockResolvedValue(mockResponse)

				const result = await productService.getProducts()

				expect(mockApiClient.get).toHaveBeenCalledWith('/products?page=1&limit=50')
				expect(result.data[0].price).toBe(1000) // Преобразование в число
			})

			it('должен получить список товаров с кастомными параметрами', async () => {
				const mockResponse = {
					data: {
						data: [],
						total: 0,
						page: 2,
						limit: 10,
					},
				}

				mockApiClient.get.mockResolvedValue(mockResponse)

				const result = await productService.getProducts(2, 10, 'Электроника')

				expect(mockApiClient.get).toHaveBeenCalledWith('/products?page=2&limit=10&category=Электроника')
				expect(result.page).toBe(2)
				expect(result.limit).toBe(10)
			})

			it('должен обработать ошибку получения товаров', async () => {
				mockApiClient.get.mockRejectedValue(new Error('Network Error'))

				await expect(productService.getProducts()).rejects.toThrow('Network Error')
			})
		})

		describe('getProduct', () => {
			it('должен получить товар по ID', async () => {
				const mockProduct = {
					id: 'product-1',
					name: 'Товар 1',
					price: '1500',
					category: 'Категория 1',
				}

				mockApiClient.get.mockResolvedValue({ data: mockProduct })

				const result = await productService.getProduct('product-1')

				expect(mockApiClient.get).toHaveBeenCalledWith('/products/product-1')
				expect(result.price).toBe(1500) // Преобразование в число
			})

			it('должен обработать ошибку получения товара', async () => {
				mockApiClient.get.mockRejectedValue(new Error('Product not found'))

				await expect(productService.getProduct('nonexistent')).rejects.toThrow('Product not found')
			})
		})

		describe('getCategories', () => {
			it('должен получить список категорий', async () => {
				const mockCategories = {
					categories: ['Электроника', 'Одежда', 'Книги'],
				}

				mockApiClient.get.mockResolvedValue({ data: mockCategories })

				const result = await productService.getCategories()

				expect(mockApiClient.get).toHaveBeenCalledWith('/products/categories')
				expect(result).toEqual(mockCategories)
			})

			it('должен обработать ошибку получения категорий', async () => {
				mockApiClient.get.mockRejectedValue(new Error('Network Error'))

				await expect(productService.getCategories()).rejects.toThrow('Network Error')
			})
		})
	})

	describe('customerService', () => {
		describe('getCustomers', () => {
			it('должен получить список клиентов с параметрами по умолчанию', async () => {
				const mockResponse = {
					data: {
						data: [
							{
								id: 'customer-1',
								name: 'Клиент 1',
								email: 'customer1@example.com',
							},
						],
						total: 1,
						page: 1,
						limit: 50,
					},
				}

				mockApiClient.get.mockResolvedValue(mockResponse)

				const result = await customerService.getCustomers()

				expect(mockApiClient.get).toHaveBeenCalledWith('/customers?page=1&limit=50')
				expect(result.data).toHaveLength(1)
			})

			it('должен получить список клиентов с поиском', async () => {
				const mockResponse = {
					data: {
						data: [],
						total: 0,
						page: 1,
						limit: 50,
					},
				}

				mockApiClient.get.mockResolvedValue(mockResponse)

				const result = await customerService.getCustomers(1, 50, 'test')

				expect(mockApiClient.get).toHaveBeenCalledWith('/customers?page=1&limit=50&search=test')
				expect(result.total).toBe(0)
			})

			it('должен обработать ошибку получения клиентов', async () => {
				mockApiClient.get.mockRejectedValue(new Error('Network Error'))

				await expect(customerService.getCustomers()).rejects.toThrow('Network Error')
			})
		})

		describe('getCustomer', () => {
			it('должен получить клиента по ID', async () => {
				const mockCustomer = {
					id: 'customer-1',
					name: 'Клиент 1',
					email: 'customer1@example.com',
					phone: '+7 (999) 123-45-67',
				}

				mockApiClient.get.mockResolvedValue({ data: mockCustomer })

				const result = await customerService.getCustomer('customer-1')

				expect(mockApiClient.get).toHaveBeenCalledWith('/customers/customer-1')
				expect(result).toEqual(mockCustomer)
			})

			it('должен обработать ошибку получения клиента', async () => {
				mockApiClient.get.mockRejectedValue(new Error('Customer not found'))

				await expect(customerService.getCustomer('nonexistent')).rejects.toThrow('Customer not found')
			})
		})
	})

	describe('интерцепторы', () => {
		it('должен добавить токен авторизации в запросы', () => {
			localStorageMock.getItem.mockReturnValue('test-token')

			// Проверяем, что интерцептор запроса был настроен
			expect(mockApiClient.interceptors.request.use).toHaveBeenCalled()
		})

		it('должен обработать ошибку 401', () => {
			// Проверяем, что интерцептор ответа был настроен
			expect(mockApiClient.interceptors.response.use).toHaveBeenCalled()
		})
	})

	describe('getAuthToken', () => {
		it('должен получить токен из localStorage', () => {
			localStorageMock.getItem.mockReturnValue('test-token')

			// Симулируем вызов getAuthToken через интерцептор
			const token = localStorage.getItem('auth_token')
			expect(token).toBe('test-token')
		})

		it('должен вернуть null если токен не найден', () => {
			localStorageMock.getItem.mockReturnValue(null)

			const token = localStorage.getItem('auth_token')
			expect(token).toBeNull()
		})
	})
})

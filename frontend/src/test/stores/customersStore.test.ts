import { customerService } from '@/services/api'
import { useCustomersStore } from '@/stores/customersStore'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем customerService
vi.mock('@/services/api', () => ({
	customerService: {
		getCustomers: vi.fn(),
		getCustomer: vi.fn(),
	},
}))

describe('CustomersStore', () => {
	let customersStore: any

	beforeEach(() => {
		setActivePinia(createPinia())
		customersStore = useCustomersStore()
		vi.clearAllMocks()
	})

	describe('initial state', () => {
		it('должен иметь начальное состояние', () => {
			expect(customersStore.customers).toEqual([])
			expect(customersStore.loading).toBe(false)
			expect(customersStore.error).toBeNull()
		})
	})

	describe('getCustomerById', () => {
		it('должен найти клиента по ID', () => {
			const mockCustomers = [
				{
					id: 'customer-1',
					name: 'Клиент 1',
					email: 'customer1@example.com',
				},
				{
					id: 'customer-2',
					name: 'Клиент 2',
					email: 'customer2@example.com',
				},
			]

			customersStore.customers = mockCustomers

			const customer = customersStore.getCustomerById('customer-1')
			expect(customer).toEqual(mockCustomers[0])
		})

		it('должен вернуть undefined если клиент не найден', () => {
			customersStore.customers = []

			const customer = customersStore.getCustomerById('nonexistent')
			expect(customer).toBeUndefined()
		})
	})

	describe('getCustomerDisplayName', () => {
		it('должен вернуть полное имя клиента', () => {
			const customer = {
				id: 'customer-1',
				firstName: 'Иван',
				lastName: 'Иванов',
				email: 'ivan@example.com',
			}

			const displayName = customersStore.getCustomerDisplayName(customer)
			expect(displayName).toBe('Иван Иванов')
		})

		it('должен вернуть только имя если нет фамилии', () => {
			const customer = {
				id: 'customer-1',
				firstName: 'Иван',
				lastName: '',
				email: 'ivan@example.com',
			}

			const displayName = customersStore.getCustomerDisplayName(customer)
			expect(displayName).toBe('Иван')
		})

		it('должен вернуть email если нет имени', () => {
			const customer = {
				id: 'customer-1',
				firstName: '',
				lastName: '',
				email: 'ivan@example.com',
			}

			const displayName = customersStore.getCustomerDisplayName(customer)
			expect(displayName).toBe('ivan@example.com')
		})

		it('должен обработать null значения', () => {
			const customer = {
				id: 'customer-1',
				firstName: null,
				lastName: null,
				email: 'ivan@example.com',
			}

			const displayName = customersStore.getCustomerDisplayName(customer)
			expect(displayName).toBe('ivan@example.com')
		})
	})

	describe('searchCustomers', () => {
		beforeEach(() => {
			customersStore.customers = [
				{
					id: 'customer-1',
					firstName: 'Иван',
					lastName: 'Иванов',
					email: 'ivan@example.com',
				},
				{
					id: 'customer-2',
					firstName: 'Петр',
					lastName: 'Петров',
					email: 'petr@example.com',
				},
				{
					id: 'customer-3',
					firstName: '',
					lastName: '',
					email: 'test@example.com',
				},
			]
		})

		it('должен вернуть всех клиентов при пустом запросе', () => {
			const results = customersStore.searchCustomers('')
			expect(results).toEqual(customersStore.customers)
		})

		it('должен вернуть всех клиентов при запросе из пробелов', () => {
			const results = customersStore.searchCustomers('   ')
			expect(results).toEqual(customersStore.customers)
		})

		it('должен найти клиента по имени', () => {
			const results = customersStore.searchCustomers('Иван')
			expect(results).toHaveLength(1)
			expect(results[0].id).toBe('customer-1')
		})

		it('должен найти клиента по фамилии', () => {
			const results = customersStore.searchCustomers('Петров')
			expect(results).toHaveLength(1)
			expect(results[0].id).toBe('customer-2')
		})

		it('должен найти клиента по email', () => {
			const results = customersStore.searchCustomers('ivan@example.com')
			expect(results).toHaveLength(1)
			expect(results[0].id).toBe('customer-1')
		})

		it('должен найти клиента по частичному email', () => {
			const results = customersStore.searchCustomers('ivan')
			expect(results).toHaveLength(1)
			expect(results[0].id).toBe('customer-1')
		})

		it('должен быть нечувствительным к регистру', () => {
			const results = customersStore.searchCustomers('ИВАН')
			expect(results).toHaveLength(1)
			expect(results[0].id).toBe('customer-1')
		})

		it('должен вернуть пустой массив если ничего не найдено', () => {
			const results = customersStore.searchCustomers('nonexistent')
			expect(results).toEqual([])
		})
	})

	describe('loadCustomers', () => {
		it('должен успешно загрузить клиентов', async () => {
			const mockResponse = {
				data: [
					{
						id: 'customer-1',
						name: 'Клиент 1',
						email: 'customer1@example.com',
					},
					{
						id: 'customer-2',
						name: 'Клиент 2',
						email: 'customer2@example.com',
					},
				],
				total: 2,
				page: 1,
				limit: 50,
			}

			customerService.getCustomers.mockResolvedValue(mockResponse)

			await customersStore.loadCustomers()

			expect(customersStore.customers).toEqual(mockResponse.data)
			expect(customersStore.loading).toBe(false)
			expect(customersStore.error).toBeNull()
		})

		it('должен обработать ошибку загрузки клиентов', async () => {
			const mockError = new Error('Network Error')
			customerService.getCustomers.mockRejectedValue(mockError)

			await customersStore.loadCustomers()

			expect(customersStore.error).toBe('Network Error')
			expect(customersStore.loading).toBe(false)
		})

		it('должен установить loading в true во время загрузки', async () => {
			customerService.getCustomers.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)))

			const loadPromise = customersStore.loadCustomers()
			expect(customersStore.loading).toBe(true)

			await loadPromise
			expect(customersStore.loading).toBe(false)
		})
	})

	describe('refreshCustomers', () => {
		it('должен обновить список клиентов', async () => {
			const mockResponse = {
				data: [
					{
						id: 'customer-1',
						name: 'Обновленный клиент',
						email: 'updated@example.com',
					},
				],
				total: 1,
				page: 1,
				limit: 50,
			}

			customerService.getCustomers.mockResolvedValue(mockResponse)

			await customersStore.refreshCustomers()

			expect(customerService.getCustomers).toHaveBeenCalled()
			expect(customersStore.customers).toEqual(mockResponse.data)
		})
	})
})

import Orders from '@/pages/Orders.vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем orderStore
const mockOrderStore = {
	orders: [
		{
			id: 'order-1',
			customerId: 'customer-1',
			totalAmount: 5000,
			isBigOrder: false,
			createdAt: '2023-01-01T00:00:00Z',
			items: [
				{
					productId: 'product-1',
					qty: 2,
					price: 2500,
				},
			],
		},
		{
			id: 'order-2',
			customerId: 'customer-2',
			totalAmount: 15000,
			isBigOrder: true,
			createdAt: '2023-01-02T00:00:00Z',
			items: [
				{
					productId: 'product-2',
					qty: 1,
					price: 15000,
				},
			],
		},
	],
	getOrder: vi.fn(),
}

vi.mock('@/stores/orderStore', () => ({
	useOrderStore: () => mockOrderStore,
}))

// Мокаем компонент OrderForm
vi.mock('@/components/OrderForm', () => ({
	default: {
		name: 'OrderForm',
		template: '<div class="order-form">Order Form Component</div>',
		emits: ['order-created'],
	},
}))

describe('Orders.vue', () => {
	let wrapper: any

	beforeEach(() => {
		setActivePinia(createPinia())
		vi.clearAllMocks()

		wrapper = mount(Orders, {
			global: {
				plugins: [createPinia()],
				stubs: {
					RouterLink: {
						template: '<a><slot /></a>',
						props: ['to'],
					},
				},
			},
		})
	})

	it('должен отрендерить заголовок страницы', () => {
		expect(wrapper.find('h1').text()).toBe('Заказы')
		expect(wrapper.find('.btn-primary').text()).toBe('Создать новый заказ')
	})

	it('должен отрендерить форму создания заказа', () => {
		expect(wrapper.findComponent({ name: 'OrderForm' }).exists()).toBe(true)
	})

	it('должен показать состояние загрузки', async () => {
		wrapper.vm.loading = true
		await wrapper.vm.$nextTick()

		expect(wrapper.find('.loading-state').exists()).toBe(true)
		expect(wrapper.text()).toContain('Загрузка заказов...')
	})

	it('должен отрендерить таблицу заказов', () => {
		const table = wrapper.find('table')
		expect(table.exists()).toBe(true)

		const rows = wrapper.findAll('tbody tr')
		expect(rows).toHaveLength(2)

		// Проверяем первую строку
		const firstRow = rows[0]
		expect(firstRow.find('td').text()).toBe('order-1')
		expect(firstRow.text()).toContain('customer-1')
		expect(firstRow.text()).toContain('1 товаров')
		expect(firstRow.text()).toContain('$5,000')
		expect(firstRow.text()).toContain('Обычный')
	})

	it('должен показать пустое состояние', async () => {
		mockOrderStore.orders = []

		wrapper = mount(Orders, {
			global: {
				plugins: [createPinia()],
				stubs: {
					RouterLink: {
						template: '<a><slot /></a>',
						props: ['to'],
					},
				},
			},
		})

		await wrapper.vm.$nextTick()

		expect(wrapper.find('.empty-state').exists()).toBe(true)
		expect(wrapper.text()).toContain('Заказы не найдены')
	})

	it('должен загрузить заказы при монтировании', () => {
		expect(wrapper.vm.orders).toEqual(mockOrderStore.orders)
	})

	it('должен обработать создание нового заказа', () => {
		const newOrder = {
			id: 'order-3',
			customerId: 'customer-3',
			totalAmount: 3000,
			isBigOrder: false,
			createdAt: '2023-01-03T00:00:00Z',
			items: [],
		}

		wrapper.vm.handleOrderCreated(newOrder)

		expect(wrapper.vm.orders).toContain(newOrder)
		expect(wrapper.vm.orders[0]).toBe(newOrder) // Должен быть первым
	})

	it('должен открыть модальное окно при просмотре заказа', async () => {
		const mockOrder = {
			id: 'order-1',
			customerId: 'customer-1',
			totalAmount: 5000,
			isBigOrder: false,
			createdAt: '2023-01-01T00:00:00Z',
			items: [
				{
					productId: 'product-1',
					qty: 2,
					price: 2500,
				},
			],
		}

		mockOrderStore.getOrder.mockResolvedValue(mockOrder)

		const viewButton = wrapper.find('.btn-sm')
		await viewButton.trigger('click')

		expect(mockOrderStore.getOrder).toHaveBeenCalledWith('order-1')
		expect(wrapper.vm.selectedOrder).toEqual(mockOrder)
	})

	it('должен закрыть модальное окно', () => {
		wrapper.vm.selectedOrder = { id: 'order-1' }
		wrapper.vm.closeModal()

		expect(wrapper.vm.selectedOrder).toBeNull()
	})

	it('должен отрендерить модальное окно с деталями заказа', async () => {
		const mockOrder = {
			id: 'order-1',
			customerId: 'customer-1',
			totalAmount: 5000,
			isBigOrder: false,
			createdAt: '2023-01-01T00:00:00Z',
			items: [
				{
					productId: 'product-1',
					qty: 2,
					price: 2500,
				},
			],
		}

		wrapper.vm.selectedOrder = mockOrder
		await wrapper.vm.$nextTick()

		expect(wrapper.find('.modal-overlay').exists()).toBe(true)
		expect(wrapper.find('.modal-content').exists()).toBe(true)
		expect(wrapper.find('h3').text()).toBe('Детали заказа')
	})

	it('должен отрендерить таблицу товаров в модальном окне', async () => {
		const mockOrder = {
			id: 'order-1',
			customerId: 'customer-1',
			totalAmount: 5000,
			isBigOrder: false,
			createdAt: '2023-01-01T00:00:00Z',
			items: [
				{
					productId: 'product-1',
					qty: 2,
					price: 2500,
				},
			],
		}

		wrapper.vm.selectedOrder = mockOrder
		await wrapper.vm.$nextTick()

		const itemsTable = wrapper.find('.items-table')
		expect(itemsTable.exists()).toBe(true)

		const itemRows = wrapper.findAll('.items-table tbody tr')
		expect(itemRows).toHaveLength(1)

		const firstItem = itemRows[0]
		expect(firstItem.text()).toContain('product-1')
		expect(firstItem.text()).toContain('2')
		expect(firstItem.text()).toContain('$2500.00')
		expect(firstItem.text()).toContain('$5000.00')
	})

	it('должен правильно форматировать даты', () => {
		expect(wrapper.vm.formatDate('2023-01-01T00:00:00Z')).toBe('01.01.2023')
	})

	it('должен обработать ошибку загрузки заказов', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		// Симулируем ошибку
		wrapper.vm.loadOrders = vi.fn().mockRejectedValue(new Error('Ошибка загрузки'))

		await wrapper.vm.loadOrders()

		expect(consoleErrorSpy).toHaveBeenCalledWith('Ошибка загрузки заказов:', expect.any(Error))

		consoleErrorSpy.mockRestore()
	})

	it('должен обработать ошибку загрузки деталей заказа', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		mockOrderStore.getOrder.mockRejectedValue(new Error('Ошибка загрузки'))

		await wrapper.vm.viewOrder('order-1')

		expect(consoleErrorSpy).toHaveBeenCalledWith('Ошибка загрузки деталей заказа:', expect.any(Error))

		consoleErrorSpy.mockRestore()
	})

	it('должен закрыть модальное окно при клике на overlay', async () => {
		wrapper.vm.selectedOrder = { id: 'order-1' }
		await wrapper.vm.$nextTick()

		const overlay = wrapper.find('.modal-overlay')
		await overlay.trigger('click')

		expect(wrapper.vm.selectedOrder).toBeNull()
	})

	it('должен не закрыть модальное окно при клике на содержимое', async () => {
		wrapper.vm.selectedOrder = { id: 'order-1' }
		await wrapper.vm.$nextTick()

		const content = wrapper.find('.modal-content')
		await content.trigger('click')

		expect(wrapper.vm.selectedOrder).not.toBeNull()
	})

	it('должен закрыть модальное окно при клике на кнопку закрытия', async () => {
		wrapper.vm.selectedOrder = { id: 'order-1' }
		await wrapper.vm.$nextTick()

		const closeButton = wrapper.find('.close-btn')
		await closeButton.trigger('click')

		expect(wrapper.vm.selectedOrder).toBeNull()
	})

	it('должен правильно отображать статус заказа', () => {
		const rows = wrapper.findAll('tbody tr')

		// Обычный заказ
		const normalOrderRow = rows[0]
		const normalStatus = normalOrderRow.find('.status-badge')
		expect(normalStatus.text()).toBe('Обычный')
		expect(normalStatus.classes()).toContain('normal')

		// Крупный заказ
		const bigOrderRow = rows[1]
		const bigStatus = bigOrderRow.find('.status-badge')
		expect(bigStatus.text()).toBe('Крупный заказ')
		expect(bigStatus.classes()).toContain('big')
	})
})

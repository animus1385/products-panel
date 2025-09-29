import OrderForm from '@/components/OrderForm/OrderForm.vue'
import { useAuthStore } from '@/stores/authStore'
import { mount } from '@vue/test-utils'
import axios from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Мокаем axios
vi.mock('axios', () => ({
	default: {
		get: vi.fn(),
		post: vi.fn(),
	},
}))
const mockedAxios = vi.mocked(axios)

describe('OrderForm.vue', () => {
	let wrapper: any
	let authStore: any

	beforeEach(() => {
		setActivePinia(createPinia())
		authStore = useAuthStore()

		// Устанавливаем авторизованного пользователя
		authStore.setAuth({
			user: {
				id: 'user-id',
				email: 'test@example.com',
			},
			token: 'jwt-token',
		})

		wrapper = mount(OrderForm, {
			global: {
				plugins: [createPinia()],
			},
		})

		vi.clearAllMocks()
	})

	it('должен отрендерить форму создания заказа', () => {
		expect(wrapper.find('.order-form').exists()).toBe(true)
		expect(wrapper.find('#customerId').exists()).toBe(true)
		expect(wrapper.find('button[type="submit"]').exists()).toBe(true)
	})

	it('должен загрузить список клиентов при монтировании', async () => {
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

		mockedAxios.get.mockResolvedValue({
			data: mockCustomers,
		})

		await wrapper.vm.$nextTick()

		expect(mockedAxios.get).toHaveBeenCalledWith('/customers')
	})

	it('должен загрузить список товаров при монтировании', async () => {
		const mockProducts = [
			{
				id: 'product-1',
				name: 'Товар 1',
				price: 100,
				category: 'Категория 1',
			},
			{
				id: 'product-2',
				name: 'Товар 2',
				price: 200,
				category: 'Категория 2',
			},
		]

		mockedAxios.get.mockResolvedValue({
			data: mockProducts,
		})

		await wrapper.vm.$nextTick()

		expect(mockedAxios.get).toHaveBeenCalledWith('/products')
	})

	it('должен добавить товар в заказ', async () => {
		const addItemButton = wrapper.find('.order-form__btn--outline')
		await addItemButton.trigger('click')

		expect(wrapper.vm.form.items).toHaveLength(2) // Уже есть один товар по умолчанию
	})

	it('должен удалить товар из заказа', async () => {
		// Добавляем товар
		await wrapper.vm.addItem()

		// Удаляем товар
		const removeButton = wrapper.find('button[data-testid="remove-item"]')
		await removeButton.trigger('click')

		expect(wrapper.vm.orderItems).toHaveLength(0)
	})

	it('должен обновить цену при выборе товара', async () => {
		const mockProduct = {
			id: 'product-1',
			name: 'Товар 1',
			price: 150,
			category: 'Категория 1',
		}

		// Добавляем товар
		await wrapper.vm.addItem()

		// Выбираем товар
		wrapper.vm.onProductChange(0, mockProduct)

		expect(wrapper.vm.orderItems[0].price).toBe(150)
	})

	it('должен рассчитать общую сумму заказа', async () => {
		// Добавляем товары
		await wrapper.vm.addItem()
		await wrapper.vm.addItem()

		// Устанавливаем цены и количества
		wrapper.vm.orderItems[0].price = 100
		wrapper.vm.orderItems[0].quantity = 2
		wrapper.vm.orderItems[1].price = 50
		wrapper.vm.orderItems[1].quantity = 1

		await wrapper.vm.$nextTick()

		expect(wrapper.vm.totalAmount).toBe(250) // (100 * 2) + (50 * 1)
	})

	it('должен валидировать форму перед отправкой', async () => {
		const submitButton = wrapper.find('button[type="submit"]')
		await submitButton.trigger('click')

		// Проверяем, что форма не отправлена без данных
		expect(mockedAxios.post).not.toHaveBeenCalled()
	})

	it('должен успешно создать заказ', async () => {
		// Заполняем форму
		wrapper.vm.selectedCustomerId = 'customer-1'
		await wrapper.vm.addItem()
		wrapper.vm.orderItems[0].productId = 'product-1'
		wrapper.vm.orderItems[0].quantity = 2
		wrapper.vm.orderItems[0].price = 100

		const mockOrder = {
			id: 'new-order-id',
			customerId: 'customer-1',
			totalAmount: 200,
			status: 'pending',
		}

		mockedAxios.post.mockResolvedValue({
			data: mockOrder,
		})

		const submitButton = wrapper.find('button[type="submit"]')
		await submitButton.trigger('click')

		expect(mockedAxios.post).toHaveBeenCalledWith('/orders', {
			customerId: 'customer-1',
			items: [
				{
					productId: 'product-1',
					quantity: 2,
					price: 100,
				},
			],
		})
	})

	it('должен обработать ошибку создания заказа', async () => {
		// Заполняем форму
		wrapper.vm.selectedCustomerId = 'customer-1'
		await wrapper.vm.addItem()
		wrapper.vm.orderItems[0].productId = 'product-1'
		wrapper.vm.orderItems[0].quantity = 0 // Невалидное количество

		mockedAxios.post.mockRejectedValue({
			response: {
				status: 400,
				data: {
					error: 'Количество товара должно быть больше 0',
				},
			},
		})

		const submitButton = wrapper.find('button[type="submit"]')
		await submitButton.trigger('click')

		await wrapper.vm.$nextTick()
		expect(wrapper.text()).toContain('Количество товара должно быть больше 0')
	})

	it('должен показать состояние загрузки', async () => {
		// Заполняем форму
		wrapper.vm.selectedCustomerId = 'customer-1'
		await wrapper.vm.addItem()
		wrapper.vm.orderItems[0].productId = 'product-1'
		wrapper.vm.orderItems[0].quantity = 1
		wrapper.vm.orderItems[0].price = 100

		// Мокаем медленный ответ
		mockedAxios.post.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)))

		const submitButton = wrapper.find('button[type="submit"]')
		await submitButton.trigger('click')

		expect(wrapper.vm.loading).toBe(true)
		expect(submitButton.attributes('disabled')).toBeDefined()
	})

	it('должен сбросить форму после успешного создания заказа', async () => {
		// Заполняем форму
		wrapper.vm.selectedCustomerId = 'customer-1'
		await wrapper.vm.addItem()
		wrapper.vm.orderItems[0].productId = 'product-1'
		wrapper.vm.orderItems[0].quantity = 1
		wrapper.vm.orderItems[0].price = 100

		mockedAxios.post.mockResolvedValue({
			data: {
				id: 'new-order-id',
				customerId: 'customer-1',
				totalAmount: 100,
				status: 'pending',
			},
		})

		const submitButton = wrapper.find('button[type="submit"]')
		await submitButton.trigger('click')

		await wrapper.vm.$nextTick()

		expect(wrapper.vm.selectedCustomerId).toBe('')
		expect(wrapper.vm.orderItems).toHaveLength(0)
		expect(wrapper.vm.totalAmount).toBe(0)
	})
})

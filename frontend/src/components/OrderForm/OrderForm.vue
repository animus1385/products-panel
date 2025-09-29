<template>
	<form @submit.prevent="submitOrder" class="order-form">
		<div class="order-form__group">
			<label for="customerId" class="order-form__label">Клиент:</label>
			<div class="order-form__select-wrapper">
				<select
					id="customerId"
					v-model="form.customerId"
					required
					:class="['order-form__select', { 'order-form__select--error': errors.customerId }]"
					@change="onCustomerChange">
					<option value="">Выберите клиента</option>
					<option v-for="customer in customersStore.customers" :key="customer.id" :value="customer.id">
						{{ getCustomerDisplayName(customer) }}
					</option>
				</select>
				<div v-if="customersStore.loading" class="order-form__loading-indicator">Загрузка...</div>
			</div>
			<span v-if="errors.customerId" class="order-form__error-message">{{ errors.customerId }}</span>
		</div>

		<div class="order-form__items-section">
			<h3 class="order-form__items-title">Товары заказа</h3>
			<div v-for="(item, index) in form.items" :key="index" class="order-form__item-row">
				<div class="order-form__product-select">
					<select
						v-model="item.productId"
						:class="['order-form__select', { 'order-form__select--error': errors[`items.${index}.productId`] }]"
						@change="onProductChange(index)">
						<option value="">Выберите товар</option>
						<option v-for="product in productsStore.getActiveProducts" :key="product.id" :value="product.id">
							{{ product.name }} - {{ formatPrice(product.price) }}
						</option>
					</select>
					<div v-if="productsStore.loading" class="order-form__loading-indicator">Загрузка...</div>
				</div>

				<div class="order-form__quantity-input">
					<label class="order-form__label">Количество:</label>
					<input
						v-model.number="item.qty"
						type="number"
						placeholder="Количество"
						min="1"
						:class="['order-form__input', { 'order-form__input--error': errors[`items.${index}.qty`] }]" />
				</div>

				<div class="order-form__price-display">
					<label class="order-form__label">Цена за единицу:</label>
					<div class="order-form__price-value">{{ formatPrice(item.price) }}</div>
				</div>

				<div class="order-form__total-display">
					<label class="order-form__label">Итого:</label>
					<div class="order-form__total-value">{{ formatPrice(item.qty * item.price) }}</div>
				</div>

				<div class="order-form__item-actions">
					<button
						v-if="form.items.length > 1"
						type="button"
						@click="removeItem(index)"
						class="order-form__btn order-form__btn--danger order-form__btn--sm">
						Удалить
					</button>
				</div>
			</div>

			<div class="order-form__add-item-section">
				<button type="button" @click="addItem" class="order-form__btn order-form__btn--outline">
					<span class="order-form__btn-icon">➕</span>
					Добавить товар
				</button>
			</div>
		</div>

		<div class="order-form__summary">
			<div class="order-form__summary-row">
				<span class="order-form__summary-label">Общая сумма:</span>
				<span class="order-form__summary-value">{{ formatPrice(totalAmount) }}</span>
			</div>
			<div class="order-form__summary-row">
				<span class="order-form__summary-label">Количество товаров:</span>
				<span class="order-form__summary-value">{{ totalItems }}</span>
			</div>
		</div>

		<div class="order-form__actions">
			<button type="submit" :disabled="loading" class="order-form__btn order-form__btn--primary">
				<span v-if="loading" class="order-form__btn-spinner"></span>
				{{ loading ? 'Создание заказа...' : 'Создать заказ' }}
			</button>
			<button type="button" @click="resetForm" class="order-form__btn order-form__btn--secondary">
				Очистить форму
			</button>
		</div>
	</form>
</template>

<script setup lang="ts">
import { useCustomersStore } from '@/stores/customersStore'
import { useProductsStore } from '@/stores/productsStore'
import type { OrderItem } from '@/types/order'
import type { Customer } from '@/types/product'
import { computed, onMounted, reactive, ref } from 'vue'

const emit = defineEmits<{
	orderCreated: [order: any]
}>()

const productsStore = useProductsStore()
const customersStore = useCustomersStore()

const loading = ref(false)

const form = reactive({
	customerId: '',
	items: [{ productId: '', qty: 1, price: 0 }] as OrderItem[],
})

const errors = reactive<Record<string, string>>({})

const totalAmount = computed(() => {
	return form.items.reduce((sum, item) => sum + item.qty * item.price, 0)
})

const totalItems = computed(() => {
	return form.items.reduce((sum, item) => sum + item.qty, 0)
})

const getCustomerDisplayName = (customer: Customer): string => {
	return customersStore.getCustomerDisplayName(customer)
}

const onCustomerChange = () => {
	delete errors.customerId
}

const onProductChange = (index: number) => {
	const item = form.items[index]
	const product = productsStore.getProductById(item.productId)
	if (product) {
		item.price = Number(product.price)
	}
	delete errors[`items.${index}.productId`]
}

const addItem = () => {
	form.items.push({ productId: '', qty: 1, price: 0 })
}

const removeItem = (index: number) => {
	if (form.items.length > 1) {
		form.items.splice(index, 1)
	}
}

const validateForm = (): boolean => {
	Object.keys(errors).forEach(key => delete errors[key])

	if (!form.customerId) {
		errors.customerId = 'Выберите клиента'
	}

	form.items.forEach((item, index) => {
		if (!item.productId) {
			errors[`items.${index}.productId`] = 'Выберите товар'
		}
		if (!item.qty || item.qty <= 0) {
			errors[`items.${index}.qty`] = 'Количество должно быть больше 0'
		}
	})

	return Object.keys(errors).length === 0
}

const submitOrder = async () => {
	if (!validateForm()) return

	loading.value = true
	try {
		const orderData = {
			customerId: form.customerId,
			items: form.items.map(item => ({
				productId: item.productId,
				qty: item.qty,
				price: item.price,
			})),
		}

		const token = localStorage.getItem('auth_token')
		const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/orders`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${token}`,
			},
			body: JSON.stringify(orderData),
		})

		if (!response.ok) {
			throw new Error('Ошибка создания заказа')
		}

		const order = await response.json()
		emit('orderCreated', order)
		resetForm()
		alert('Заказ успешно создан!')
	} catch (error) {
		alert('Ошибка создания заказа')
	} finally {
		loading.value = false
	}
}

const resetForm = () => {
	form.customerId = ''
	form.items = [{ productId: '', qty: 1, price: 0 }]
	Object.keys(errors).forEach(key => delete errors[key])
}

const formatPrice = (price: number): string => {
	return new Intl.NumberFormat('ru-RU', {
		style: 'currency',
		currency: 'RUB',
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	}).format(price)
}

onMounted(async () => {
	await Promise.all([productsStore.loadProducts(), customersStore.loadCustomers()])
})
</script>

<style scoped lang="scss">
@import './OrderForm.scss';
</style>

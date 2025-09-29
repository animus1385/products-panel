<template>
	<div class="products-page">
		<div class="products-page__container">
			<div class="products-page__header">
				<h1 class="products-page__title">🛍️ Управление товарами</h1>
				<p class="products-page__subtitle">Добавление и редактирование товаров в каталоге</p>
			</div>

			<div v-if="loading" class="products-page__loading">
				<div class="products-page__loading-spinner"></div>
				<p class="products-page__loading-text">Загрузка товаров...</p>
			</div>

			<div v-else class="products-page__content">
				<div v-if="showSuccessMessage" class="products-page__success-message">
					<span class="products-page__success-icon">✅</span>
					<span class="products-page__success-text">{{ successMessage }}</span>
				</div>

				<div class="products-page__main-layout">
					<div class="products-page__card products-page__card--form">
						<div class="products-page__card-header">
							<h2 class="products-page__card-title">
								📝 {{ isEditing ? 'Редактировать товар' : 'Добавить новый товар' }}
							</h2>
						</div>

						<form @submit.prevent="handleSubmit" class="products-page__form">
							<div class="products-page__form-grid">
								<div class="products-page__form-group">
									<label for="name" class="products-page__label">Название товара *</label>
									<input
										id="name"
										v-model="productForm.name"
										type="text"
										class="products-page__input"
										placeholder="Введите название товара"
										required />
								</div>

								<div class="products-page__form-group">
									<label for="description" class="products-page__label">Описание</label>
									<textarea
										id="description"
										v-model="productForm.description"
										class="products-page__textarea"
										placeholder="Введите описание товара"
										rows="3"></textarea>
								</div>

								<div class="products-page__form-group">
									<label for="price" class="products-page__label">Цена *</label>
									<input
										id="price"
										v-model.number="productForm.price"
										type="number"
										step="0.01"
										min="0"
										class="products-page__input"
										placeholder="0.00"
										required />
								</div>

								<div class="products-page__form-group">
									<label for="category" class="products-page__label">Категория</label>
									<select id="category" v-model="productForm.category" class="products-page__select">
										<option value="">Выберите категорию</option>
										<option value="electronics">Электроника</option>
										<option value="clothing">Одежда</option>
										<option value="books">Книги</option>
										<option value="home">Дом и сад</option>
										<option value="sports">Спорт</option>
										<option value="beauty">Красота</option>
										<option value="food">Продукты питания</option>
										<option value="other">Другое</option>
									</select>
								</div>

								<div class="products-page__form-group">
									<label for="stock" class="products-page__label">Количество на складе</label>
									<input
										id="stock"
										v-model.number="productForm.stock"
										type="number"
										min="0"
										class="products-page__input"
										placeholder="0" />
								</div>

								<div class="products-page__form-group">
									<label for="sku" class="products-page__label">Артикул (SKU)</label>
									<input
										id="sku"
										v-model="productForm.sku"
										type="text"
										class="products-page__input"
										placeholder="Введите артикул" />
								</div>

								<div class="products-page__form-group">
									<label for="imageUrl" class="products-page__label">URL изображения</label>
									<input
										id="imageUrl"
										v-model="productForm.imageUrl"
										type="url"
										class="products-page__input"
										placeholder="https://example.com/image.jpg" />
								</div>

								<div class="products-page__form-group">
									<label for="isActive" class="products-page__label">Статус</label>
									<div class="products-page__checkbox-group">
										<input
											id="isActive"
											v-model="productForm.isActive"
											type="checkbox"
											class="products-page__checkbox" />
										<label for="isActive" class="products-page__checkbox-label">Товар активен</label>
									</div>
								</div>
							</div>

							<div class="products-page__form-actions">
								<button type="submit" class="products-page__btn products-page__btn--primary" :disabled="submitting">
									<span v-if="submitting" class="products-page__btn-spinner"></span>
									<span v-else class="products-page__btn-icon">{{ isEditing ? '💾' : '➕' }}</span>
									{{ submitting ? 'Сохранение...' : isEditing ? 'Обновить товар' : 'Добавить товар' }}
								</button>

								<button
									v-if="isEditing"
									type="button"
									class="products-page__btn products-page__btn--outline"
									@click="cancelEdit">
									<span class="products-page__btn-icon">❌</span>
									Отмена
								</button>

								<button type="button" class="products-page__btn products-page__btn--secondary" @click="resetForm">
									<span class="products-page__btn-icon">🔄</span>
									Очистить форму
								</button>
							</div>
						</form>
					</div>

					<div class="products-page__card products-page__card--list">
						<div class="products-page__card-header">
							<h2 class="products-page__card-title">📋 Список товаров</h2>
							<div class="products-page__card-actions">
								<input v-model="searchQuery" type="text" class="products-page__search" placeholder="Поиск товаров..." />
							</div>
						</div>

						<div v-if="filteredProducts.length === 0" class="products-page__empty-state">
							<p class="products-page__empty-text">Товары не найдены</p>
						</div>

						<div v-else class="products-page__products-list">
							<div v-for="product in filteredProducts" :key="product.id" class="products-page__product-item">
								<div class="products-page__product-image">
									<img
										v-if="product.imageUrl"
										:src="product.imageUrl"
										:alt="product.name"
										class="products-page__product-img" />
									<div v-else class="products-page__product-placeholder">📦</div>
								</div>

								<div class="products-page__product-info">
									<h3 class="products-page__product-name">{{ product.name }}</h3>
									<p v-if="product.description" class="products-page__product-description">{{ product.description }}</p>
									<div class="products-page__product-meta">
										<span class="products-page__product-price">{{ formatPrice(product.price) }}</span>
										<span v-if="product.category" class="products-page__product-category">{{
											getCategoryLabel(product.category)
										}}</span>
										<span v-if="product.stock !== undefined" class="products-page__product-stock"
											>Остаток: {{ product.stock }}</span
										>
									</div>
								</div>

								<div class="products-page__product-actions">
									<button
										@click="editProduct(product)"
										class="products-page__action-btn products-page__action-btn--edit"
										title="Редактировать">
										✏️
									</button>
									<button
										@click="deleteProduct(product.id)"
										class="products-page__action-btn products-page__action-btn--delete"
										title="Удалить">
										🗑️
									</button>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { useProductsStore } from '@/stores/productsStore'
import type { Product } from '@/types/product'
import { computed, onMounted, ref } from 'vue'

const productsStore = useProductsStore()

const loading = ref(true)
const submitting = ref(false)
const isEditing = ref(false)
const editingProductId = ref<string | null>(null)
const showSuccessMessage = ref(false)
const successMessage = ref('')
const searchQuery = ref('')

const productForm = ref({
	name: '',
	description: '',
	price: 0,
	category: '',
	stock: 0,
	sku: '',
	imageUrl: '',
	isActive: true,
})

const products = computed(() => productsStore.products)

const filteredProducts = computed(() => {
	if (!searchQuery.value) return products.value

	const query = searchQuery.value.toLowerCase()
	return products.value.filter(
		product =>
			product.name.toLowerCase().includes(query) ||
			product.description?.toLowerCase().includes(query) ||
			product.category?.toLowerCase().includes(query),
	)
})

const loadProducts = async () => {
	try {
		loading.value = true
		await productsStore.loadProducts()
	} catch (error) {
	} finally {
		loading.value = false
	}
}

const handleSubmit = async () => {
	try {
		submitting.value = true

		if (isEditing.value && editingProductId.value) {
			await productsStore.updateProduct(editingProductId.value, productForm.value)
			showSuccess('Товар успешно обновлен!')
		} else {
			await productsStore.createProduct(productForm.value)
			showSuccess('Товар успешно добавлен!')
		}

		resetForm()
	} catch (error) {
	} finally {
		submitting.value = false
	}
}

const editProduct = (product: Product) => {
	isEditing.value = true
	editingProductId.value = product.id
	productForm.value = {
		name: product.name,
		description: product.description || '',
		price: product.price,
		category: product.category || '',
		stock: product.stock || 0,
		sku: product.sku || '',
		imageUrl: product.imageUrl || '',
		isActive: product.isActive !== false,
	}
}

const deleteProduct = async (productId: string) => {
	if (!confirm('Вы уверены, что хотите удалить этот товар?')) return

	try {
		await productsStore.deleteProduct(productId)
		showSuccess('Товар успешно удален!')
	} catch (error) {}
}

const cancelEdit = () => {
	isEditing.value = false
	editingProductId.value = null
	resetForm()
}

const resetForm = () => {
	productForm.value = {
		name: '',
		description: '',
		price: 0,
		category: '',
		stock: 0,
		sku: '',
		imageUrl: '',
		isActive: true,
	}
	isEditing.value = false
	editingProductId.value = null
}

const showSuccess = (message: string) => {
	successMessage.value = message
	showSuccessMessage.value = true
	setTimeout(() => {
		showSuccessMessage.value = false
	}, 3000)
}

const formatPrice = (price: number): string => {
	return new Intl.NumberFormat('ru-RU', {
		style: 'currency',
		currency: 'RUB',
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	}).format(price)
}

const getCategoryLabel = (category: string): string => {
	const categories: Record<string, string> = {
		electronics: 'Электроника',
		clothing: 'Одежда',
		books: 'Книги',
		home: 'Дом и сад',
		sports: 'Спорт',
		beauty: 'Красота',
		food: 'Продукты питания',
		other: 'Другое',
	}
	return categories[category] || category
}

onMounted(() => {
	loadProducts()
})
</script>

<style scoped lang="scss">
@import './Products.scss';
</style>

import { api } from '@/services/api'
import type { Product } from '@/types/product'
import { defineStore } from 'pinia'

export const useProductsStore = defineStore('products', {
	state: () => ({
		products: [] as Product[],
		loading: false,
		error: null as string | null,
	}),

	getters: {
		getProductById: state => (id: string) => {
			return state.products.find(product => product.id === id)
		},

		getProductsByCategory: state => (category: string) => {
			return state.products.filter(product => product.category === category)
		},

		getActiveProducts: state => {
			return state.products.filter(product => product.isActive !== false)
		},
	},

	actions: {
		async loadProducts() {
			try {
				this.loading = true
				this.error = null

				const response = await api.get('/products')
				this.products = response.data
			} catch (error) {
				this.error = 'Не удалось загрузить товары'
				throw error
			} finally {
				this.loading = false
			}
		},

		async createProduct(productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) {
			try {
				this.loading = true
				this.error = null

				const response = await api.post('/products', productData)
				const newProduct = response.data

				this.products.unshift(newProduct)
				return newProduct
			} catch (error) {
				this.error = 'Не удалось создать товар'
				throw error
			} finally {
				this.loading = false
			}
		},

		async updateProduct(id: string, productData: Partial<Product>) {
			try {
				this.loading = true
				this.error = null

				const response = await api.put(`/products/${id}`, productData)
				const updatedProduct = response.data

				const index = this.products.findIndex(product => product.id === id)
				if (index !== -1) {
					this.products[index] = updatedProduct
				}

				return updatedProduct
			} catch (error) {
				this.error = 'Не удалось обновить товар'
				throw error
			} finally {
				this.loading = false
			}
		},

		async deleteProduct(id: string) {
			try {
				this.loading = true
				this.error = null

				await api.delete(`/products/${id}`)

				this.products = this.products.filter(product => product.id !== id)
			} catch (error) {
				this.error = 'Не удалось удалить товар'
				throw error
			} finally {
				this.loading = false
			}
		},

		async getProduct(id: string) {
			try {
				this.loading = true
				this.error = null

				const response = await api.get(`/products/${id}`)
				return response.data
			} catch (error) {
				this.error = 'Не удалось получить товар'
				throw error
			} finally {
				this.loading = false
			}
		},
	},
})

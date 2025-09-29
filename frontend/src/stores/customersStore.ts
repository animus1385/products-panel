import { customerService } from '@/services/api'
import type { Customer } from '@/types/user'
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useCustomersStore = defineStore('customers', () => {
	const customers = ref<Customer[]>([])
	const loading = ref(false)
	const error = ref<string | null>(null)

	const getCustomerById = (id: string) => {
		return customers.value.find(customer => customer.id === id)
	}

	const getCustomerDisplayName = (customer: Customer): string => {
		const firstName = customer.firstName || ''
		const lastName = customer.lastName || ''
		const name = [firstName, lastName].filter(Boolean).join(' ')
		return name || customer.email
	}

	const searchCustomers = (query: string) => {
		if (!query.trim()) return customers.value

		const lowerQuery = query.toLowerCase()
		return customers.value.filter(customer => {
			const name = getCustomerDisplayName(customer).toLowerCase()
			const email = customer.email.toLowerCase()
			return name.includes(lowerQuery) || email.includes(lowerQuery)
		})
	}

	const loadCustomers = async () => {
		loading.value = true
		error.value = null
		try {
			const response = await customerService.getCustomers()
			customers.value = response.data
		} catch (err: any) {
			error.value = err.message || 'Ошибка загрузки клиентов'
		} finally {
			loading.value = false
		}
	}

	const refreshCustomers = async () => {
		await loadCustomers()
	}

	return {
		customers,
		loading,
		error,
		getCustomerById,
		getCustomerDisplayName,
		searchCustomers,
		loadCustomers,
		refreshCustomers,
	}
})

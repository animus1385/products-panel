import type { AuthResponse, ChangePasswordRequest, UpdateProfileRequest, User } from '@/types/user'
import axios from 'axios'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const api = axios.create({
	baseURL: API_BASE_URL,
	headers: {
		'Content-Type': 'application/json',
	},
})

export const useAuthStore = defineStore('auth', () => {
	const user = ref<User | null>(null)
	const token = ref<string | null>(localStorage.getItem('auth_token'))
	const loading = ref(false)

	const savedUser = localStorage.getItem('user')
	if (savedUser) {
		try {
			user.value = JSON.parse(savedUser)
		} catch (error) {
			localStorage.removeItem('user')
		}
	}

	const setAuth = (authData: AuthResponse) => {
		user.value = authData.user
		token.value = authData.token
		localStorage.setItem('auth_token', authData.token)
		localStorage.setItem('user', JSON.stringify(authData.user))
		api.defaults.headers.common['Authorization'] = `Bearer ${authData.token}`
	}

	const clearAuth = () => {
		user.value = null
		token.value = null
		localStorage.removeItem('auth_token')
		localStorage.removeItem('user')
		delete api.defaults.headers.common['Authorization']
	}

	const login = async (email: string, password: string) => {
		loading.value = true
		try {
			const response = await api.post('/auth/login', { email, password })
			setAuth(response.data)
			return response.data
		} finally {
			loading.value = false
		}
	}

	const register = async (email: string, password: string) => {
		loading.value = true
		try {
			const response = await api.post('/auth/register', { email, password })
			setAuth(response.data)
			return response.data
		} finally {
			loading.value = false
		}
	}

	const logout = () => {
		clearAuth()
	}

	const getProfile = async () => {
		loading.value = true
		try {
			const response = await api.get('/auth/profile')
			user.value = response.data
			localStorage.setItem('user', JSON.stringify(response.data))
			return response.data
		} finally {
			loading.value = false
		}
	}

	const updateProfile = async (profileData: UpdateProfileRequest) => {
		loading.value = true
		try {
			const response = await api.put('/auth/profile', profileData)
			user.value = response.data
			localStorage.setItem('user', JSON.stringify(response.data))
			return response.data
		} finally {
			loading.value = false
		}
	}

	const changePassword = async (passwordData: ChangePasswordRequest) => {
		loading.value = true
		try {
			const response = await api.post('/auth/change-password', passwordData)
			return response.data
		} finally {
			loading.value = false
		}
	}

	const isAuthenticated = computed(() => !!token.value)

	const updateUser = (userData: User) => {
		user.value = userData
		localStorage.setItem('user', JSON.stringify(userData))
	}

	const initializeAuth = () => {
		if (token.value) {
			api.defaults.headers.common['Authorization'] = `Bearer ${token.value}`
		}
	}

	return {
		user,
		token,
		loading,
		login,
		register,
		logout,
		getProfile,
		updateProfile,
		changePassword,
		setAuth,
		clearAuth,
		updateUser,
		isAuthenticated,
		initializeAuth,
	}
})

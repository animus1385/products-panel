import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createRouter, createWebHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/stores/authStore'

describe('Router', () => {
	let router: any
	let authStore: any

	beforeEach(() => {
		setActivePinia(createPinia())
		authStore = useAuthStore()

		router = createRouter({
			history: createWebHistory(),
			routes: [
				{
					path: '/',
					name: 'Dashboard',
					component: { template: '<div>Dashboard</div>' },
					meta: { requiresAuth: true },
				},
				{
					path: '/login',
					name: 'Login',
					component: { template: '<div>Login</div>' },
					meta: { requiresAuth: false },
				},
				{
					path: '/register',
					name: 'Register',
					component: { template: '<div>Register</div>' },
					meta: { requiresAuth: false },
				},
				{
					path: '/orders',
					name: 'Orders',
					component: { template: '<div>Orders</div>' },
					meta: { requiresAuth: true },
				},
				{
					path: '/analytics',
					name: 'Analytics',
					component: { template: '<div>Analytics</div>' },
					meta: { requiresAuth: true },
				},
				{
					path: '/profile',
					name: 'Profile',
					component: { template: '<div>Profile</div>' },
					meta: { requiresAuth: true },
				},
			],
		})

		// Добавляем guard для проверки авторизации
		router.beforeEach((to: any, from: any, next: any) => {
			const requiresAuth = to.matched.some((record: any) => record.meta.requiresAuth)

			if (requiresAuth && !authStore.isAuthenticated) {
				next('/login')
			} else if (to.path === '/login' && authStore.isAuthenticated) {
				next('/')
			} else {
				next()
			}
		})
	})

	describe('навигация для неавторизованных пользователей', () => {
		it('должен перенаправить на страницу входа при попытке доступа к защищенной странице', async () => {
			authStore.isAuthenticated = false

			await router.push('/orders')

			expect(router.currentRoute.value.path).toBe('/login')
		})

		it('должен разрешить доступ к странице входа', async () => {
			authStore.isAuthenticated = false

			await router.push('/login')

			expect(router.currentRoute.value.path).toBe('/login')
		})

		it('должен разрешить доступ к странице регистрации', async () => {
			authStore.isAuthenticated = false

			await router.push('/register')

			expect(router.currentRoute.value.path).toBe('/register')
		})
	})

	describe('навигация для авторизованных пользователей', () => {
		beforeEach(() => {
			authStore.isAuthenticated = true
		})

		it('должен разрешить доступ к защищенным страницам', async () => {
			await router.push('/orders')

			expect(router.currentRoute.value.path).toBe('/orders')
		})

		it('должен перенаправить на главную страницу при попытке доступа к странице входа', async () => {
			await router.push('/login')

			expect(router.currentRoute.value.path).toBe('/')
		})

		it('должен перенаправить на главную страницу при попытке доступа к странице регистрации', async () => {
			await router.push('/register')

			expect(router.currentRoute.value.path).toBe('/')
		})

		it('должен разрешить доступ к странице аналитики', async () => {
			await router.push('/analytics')

			expect(router.currentRoute.value.path).toBe('/analytics')
		})

		it('должен разрешить доступ к странице профиля', async () => {
			await router.push('/profile')

			expect(router.currentRoute.value.path).toBe('/profile')
		})
	})

	describe('изменение состояния авторизации', () => {
		it('должен перенаправить на страницу входа после выхода из системы', async () => {
			// Сначала авторизуемся
			authStore.isAuthenticated = true
			await router.push('/orders')

			// Затем выходим из системы
			authStore.isAuthenticated = false
			await router.push('/orders')

			expect(router.currentRoute.value.path).toBe('/login')
		})

		it('должен перенаправить на главную страницу после входа в систему', async () => {
			// Сначала не авторизованы
			authStore.isAuthenticated = false
			await router.push('/login')

			// Затем авторизуемся
			authStore.isAuthenticated = true
			await router.push('/login')

			expect(router.currentRoute.value.path).toBe('/')
		})
	})

	describe('валидация маршрутов', () => {
		it('должен иметь все необходимые маршруты', () => {
			const routes = router.getRoutes()

			const routeNames = routes.map((route: any) => route.name)

			expect(routeNames).toContain('Dashboard')
			expect(routeNames).toContain('Login')
			expect(routeNames).toContain('Register')
			expect(routeNames).toContain('Orders')
			expect(routeNames).toContain('Analytics')
			expect(routeNames).toContain('Profile')
		})

		it('должен правильно определить мета-данные для защищенных маршрутов', () => {
			const routes = router.getRoutes()

			const dashboardRoute = routes.find((route: any) => route.name === 'Dashboard')
			const loginRoute = routes.find((route: any) => route.name === 'Login')

			expect(dashboardRoute.meta.requiresAuth).toBe(true)
			expect(loginRoute.meta.requiresAuth).toBe(false)
		})
	})
})

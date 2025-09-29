import { useAuthStore } from '@/stores/authStore'
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
	history: createWebHistory(),
	routes: [
		{
			path: '/',
			name: 'dashboard',
			component: () => import('@/pages/Dashboard.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/orders',
			name: 'orders',
			component: () => import('@/pages/Orders.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/orders/new',
			name: 'create-order',
			component: () => import('@/pages/Orders.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/analytics',
			name: 'analytics',
			component: () => import('@/pages/Analytics.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/profile',
			name: 'profile',
			component: () => import('@/pages/Profile.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/products',
			name: 'products',
			component: () => import('@/pages/Products.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/login',
			name: 'login',
			component: () => import('@/pages/Login.vue'),
			meta: { requiresGuest: true },
		},
		{
			path: '/register',
			name: 'register',
			component: () => import('@/pages/Register.vue'),
			meta: { requiresGuest: true },
		},
	],
})

router.beforeEach((to, from, next) => {
	const authStore = useAuthStore()

	if (to.meta.requiresAuth && !authStore.isAuthenticated) {
		next('/login')
	} else if (to.meta.requiresGuest && authStore.isAuthenticated) {
		next('/')
	} else {
		next()
	}
})

export default router

import '@/assets/styles/main.scss'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/authStore'
import { useOrderStore } from './stores/orderStore'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Инициализация stores
const authStore = useAuthStore()
const orderStore = useOrderStore()

authStore.initializeAuth()
orderStore.initializeOrders()

app.mount('#app')

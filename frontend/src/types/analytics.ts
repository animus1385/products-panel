export interface Analytics {
	ordersCount: number
	totalAmount: number
	bigOrdersCount: number
	uniqueCustomers: number
}

export interface CustomerAnalytics {
	customerId: string
	ordersCount: number
	totalAmount: number
	bigOrdersCount: number
	averageOrderValue: number
	lastOrderDate: string | null
}

export interface OrderWithDetails {
	id: string
	customerId: string
	totalAmount: string
	isBigOrder: boolean
	createdAt: string
	updatedAt: string
	items: Array<{
		id: string
		productId: string
		qty: number
		price: string
		product: {
			id: string
			name: string
			description: string | null
			price: string
			category: string | null
			isActive: boolean
		}
	}>
	customer: {
		id: string
		email: string
		firstName: string | null
		lastName: string | null
	}
}

export interface TopProduct {
	productId: string
	productName: string
	productCategory: string | null
	totalQuantity: number
	totalRevenue: number
	orderCount: number
}

export interface RevenueDataPoint {
	date: string
	revenue: number
	ordersCount: number
}

export interface AnalyticsFilters {
	period: 'week' | 'month' | 'quarter' | 'year'
	startDate?: string
	endDate?: string
	limit?: number
}

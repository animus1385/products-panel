export interface OrderItem {
	productId: string
	qty: number
	price: number
}

export interface Order {
	id: string
	customerId: string
	items: OrderItem[]
	totalAmount: number
	isBigOrder: boolean
	createdAt: string
}

export interface Analytics {
	ordersCount: number
	totalAmount: number
	bigOrdersCount: number
	uniqueCustomers: number
}

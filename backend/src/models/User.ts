import { PrismaClient, User } from '@prisma/client'

export type UserCreateInput = {
	email: string
	passwordHash: string
	firstName?: string
	lastName?: string
	phone?: string
	street?: string
	city?: string
	postalCode?: string
	country?: string
}

export type UserWithoutPassword = Omit<User, 'passwordHash'>

export class UserModel {
	constructor(private prisma: PrismaClient) {}

	async create(data: UserCreateInput): Promise<UserWithoutPassword> {
		const user = await this.prisma.user.create({
			data,
			select: {
				id: true,
				email: true,
				firstName: true,
				lastName: true,
				phone: true,
				street: true,
				city: true,
				postalCode: true,
				country: true,
				createdAt: true,
				updatedAt: true,
			},
		})
		return user
	}

	async findByEmail(email: string): Promise<User | null> {
		return await this.prisma.user.findUnique({
			where: { email },
		})
	}

	async findById(id: string): Promise<UserWithoutPassword | null> {
		return await this.prisma.user.findUnique({
			where: { id },
			select: {
				id: true,
				email: true,
				firstName: true,
				lastName: true,
				phone: true,
				street: true,
				city: true,
				postalCode: true,
				country: true,
				createdAt: true,
				updatedAt: true,
			},
		})
	}

	async findMany(page: number = 1, limit: number = 10, search?: string): Promise<UserWithoutPassword[]> {
		const skip = (page - 1) * limit

		return await this.prisma.user.findMany({
			where: {
				...(search && {
					OR: [
						{ email: { contains: search, mode: 'insensitive' } },
						{ firstName: { contains: search, mode: 'insensitive' } },
						{ lastName: { contains: search, mode: 'insensitive' } },
					],
				}),
			},
			skip,
			take: limit,
			orderBy: { email: 'asc' },
			select: {
				id: true,
				email: true,
				firstName: true,
				lastName: true,
				phone: true,
				street: true,
				city: true,
				postalCode: true,
				country: true,
				createdAt: true,
				updatedAt: true,
			},
		})
	}

	async update(id: string, data: Partial<UserCreateInput>): Promise<UserWithoutPassword> {
		return await this.prisma.user.update({
			where: { id },
			data,
			select: {
				id: true,
				email: true,
				firstName: true,
				lastName: true,
				phone: true,
				street: true,
				city: true,
				postalCode: true,
				country: true,
				createdAt: true,
				updatedAt: true,
			},
		})
	}

	async delete(id: string): Promise<UserWithoutPassword> {
		return await this.prisma.user.delete({
			where: { id },
			select: {
				id: true,
				email: true,
				firstName: true,
				lastName: true,
				phone: true,
				street: true,
				city: true,
				postalCode: true,
				country: true,
				createdAt: true,
				updatedAt: true,
			},
		})
	}

	async count(): Promise<number> {
		return await this.prisma.user.count()
	}
}

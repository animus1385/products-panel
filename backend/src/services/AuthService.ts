import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { UserCreateInput, UserModel, UserWithoutPassword } from '../models/User'

export interface AuthResponse {
	user: UserWithoutPassword
	token: string
}

export interface TokenPayload {
	id: string
	email: string
	iat?: number
	exp?: number
}

export class AuthService {
	constructor(private userModel: UserModel) {}

	async register(email: string, password: string): Promise<AuthResponse> {
		// Валидация входных данных
		this.validateEmail(email)
		this.validatePassword(password)

		// Проверка существования пользователя
		const existingUser = await this.userModel.findByEmail(email)
		if (existingUser) {
			throw new Error('Пользователь уже существует')
		}

		// Создание пользователя
		const passwordHash = await bcrypt.hash(password, 12)
		const userData: UserCreateInput = { email, passwordHash }
		const user = await this.userModel.create(userData)

		// Генерация токена
		const token = this.generateToken(user.id, user.email)

		return { user, token }
	}

	async login(email: string, password: string): Promise<AuthResponse> {
		// Валидация входных данных
		this.validateEmail(email)
		if (!password) {
			throw new Error('Пароль обязателен')
		}

		// Поиск пользователя
		const user = await this.userModel.findByEmail(email)
		if (!user) {
			throw new Error('Неверные учетные данные')
		}

		// Проверка пароля
		const isValidPassword = await bcrypt.compare(password, user.passwordHash)
		if (!isValidPassword) {
			throw new Error('Неверные учетные данные')
		}

		// Генерация токена
		const token = this.generateToken(user.id, user.email)

		// Возврат пользователя без пароля
		const { passwordHash, ...userWithoutPassword } = user
		return { user: userWithoutPassword, token }
	}

	async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<UserWithoutPassword> {
		// Валидация входных данных
		this.validatePassword(newPassword)

		// Поиск пользователя по ID для получения полных данных с паролем
		const userWithPassword = await this.userModel.findById(userId)
		if (!userWithPassword) {
			throw new Error('Пользователь не найден')
		}

		// Получение полных данных пользователя включая хеш пароля
		const fullUser = await this.userModel.findByEmail(userWithPassword.email)
		if (!fullUser) {
			throw new Error('Пользователь не найден')
		}

		// Проверка текущего пароля
		const isValidPassword = await bcrypt.compare(currentPassword, fullUser.passwordHash)
		if (!isValidPassword) {
			throw new Error('Текущий пароль неверен')
		}

		// Обновление пароля
		const passwordHash = await bcrypt.hash(newPassword, 12)
		return await this.userModel.update(userId, { passwordHash })
	}

	async getUserById(userId: string): Promise<UserWithoutPassword | null> {
		if (!userId) {
			throw new Error('ID пользователя обязателен')
		}
		return await this.userModel.findById(userId)
	}

	private generateToken(userId: string, email: string): string {
		if (!process.env.JWT_SECRET) {
			throw new Error('JWT_SECRET не настроен')
		}

		return jwt.sign({ id: userId, email }, process.env.JWT_SECRET, {
			expiresIn: process.env.JWT_EXPIRES_IN || '24h',
			issuer: 'order-management-api',
		} as jwt.SignOptions)
	}

	verifyToken(token: string): TokenPayload {
		if (!process.env.JWT_SECRET) {
			throw new Error('JWT_SECRET не настроен')
		}

		try {
			return jwt.verify(token, process.env.JWT_SECRET) as TokenPayload
		} catch (error) {
			if (error instanceof jwt.TokenExpiredError) {
				throw new Error('Токен истек')
			} else if (error instanceof jwt.JsonWebTokenError) {
				throw new Error('Неверный токен')
			}
			throw new Error('Ошибка проверки токена')
		}
	}

	refreshToken(token: string): string {
		const payload = this.verifyToken(token)
		return this.generateToken(payload.id, payload.email)
	}

	private validateEmail(email: string): void {
		if (!email) {
			throw new Error('Email обязателен')
		}

		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
		if (!emailRegex.test(email)) {
			throw new Error('Неверный формат email')
		}
	}

	private validatePassword(password: string): void {
		if (!password) {
			throw new Error('Пароль обязателен')
		}

		if (password.length < 6) {
			throw new Error('Пароль должен содержать минимум 6 символов')
		}

		// Дополнительная валидация силы пароля может быть добавлена здесь
		if (!/(?=.*[a-z])/.test(password)) {
			throw new Error('Пароль должен содержать минимум одну строчную букву')
		}

		if (!/(?=.*\d)/.test(password)) {
			throw new Error('Пароль должен содержать минимум одну цифру')
		}
	}
}

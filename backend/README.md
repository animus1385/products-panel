# Order Management Backend

Полнофункциональный backend для системы управления заказами, построенный с использованием Express.js, TypeScript, Prisma ORM и PostgreSQL.

## 🚀 Технологический стек

- **Node.js + Express.js** - Web framework
- **TypeScript** - Типизированный JavaScript
- **Prisma ORM** - Современная ORM для работы с базой данных
- **PostgreSQL** - Реляционная база данных
- **JWT** - Авторизация и аутентификация
- **bcryptjs** - Хеширование паролей
- **Winston** - Структурированное логирование
- **Jest + Supertest** - Тестирование
- **express-validator** - Валидация данных
- **express-rate-limit** - Rate limiting
- **Helmet** - Безопасность HTTP заголовков

## 📋 API Endpoints

### Авторизация (`/api/auth`)

- `POST /register` - Регистрация пользователя
- `POST /login` - Вход в систему
- `GET /profile` - Получить профиль пользователя (защищено)
- `POST /change-password` - Изменить пароль (защищено)
- `POST /refresh-token` - Обновить JWT токен (защищено)

### Заказы (`/api/orders`)

- `GET /` - Получить все заказы с пагинацией (защищено)
- `POST /` - Создать новый заказ (защищено)
- `GET /:id` - Получить заказ по ID (защищено)
- `PUT /:id` - Обновить заказ (защищено)
- `DELETE /:id` - Удалить заказ (защищено)

### Аналитика (`/api/analytics`)

- `GET /weekly` - Аналитика за последние 7 дней (защищено)
- `GET /monthly` - Аналитика за последний месяц (защищено)
- `GET /customer/:customerId` - Аналитика по клиенту (защищено)

## 🛠 Установка и запуск

### Предварительные требования

- Node.js 18+
- PostgreSQL 15+
- npm или yarn

### Локальная разработка

1. **Установка зависимостей**:

```bash
npm install
```

2. **Настройка переменных окружения**:

```bash
cp env.example .env
```

Отредактируйте `.env` файл:

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://username:password@localhost:5432/order_management
JWT_SECRET=your-very-secure-secret-key
JWT_EXPIRES_IN=24h
FRONTEND_URL=http://localhost:5173
LOG_LEVEL=info
```

3. **Настройка базы данных**:

```bash
# Генерация Prisma клиента
npm run db:generate

# Применение миграций
npm run db:migrate

# Заполнение тестовыми данными (опционально)
npm run db:seed
```

4. **Запуск в режиме разработки**:

```bash
npm run dev
```

### Production

1. **Сборка проекта**:

```bash
npm run build
```

2. **Запуск production сервера**:

```bash
npm start
```

## 🧪 Тестирование

### Запуск тестов

```bash
# Все тесты
npm test

# Тесты с покрытием
npm run test:coverage

# Тесты в watch режиме
npm run test:watch
```

### Типы тестов

- **Unit тесты** - Тестирование отдельных модулей и функций
- **Integration тесты** - Тестирование взаимодействия между компонентами
- **API тесты** - Тестирование HTTP endpoints

## 📊 Структура проекта

```
backend/
├── prisma/
│   ├── migrations/         # Миграции базы данных
│   ├── schema.prisma      # Схема Prisma
│   └── seed.ts           # Скрипт для заполнения данными
├── src/
│   ├── __tests__/        # Тесты
│   │   ├── controllers/  # Тесты контроллеров
│   │   ├── services/     # Тесты сервисов
│   │   ├── middleware/   # Тесты middleware
│   │   └── integration/  # Интеграционные тесты
│   ├── config/           # Конфигурация
│   │   └── database.ts   # Настройка Prisma
│   ├── controllers/      # HTTP контроллеры
│   │   ├── auth.ts
│   │   ├── orders.ts
│   │   └── analytics.ts
│   ├── middleware/       # Express middleware
│   │   ├── auth.ts       # JWT авторизация
│   │   ├── logger.ts     # Логирование
│   │   ├── rateLimit.ts  # Rate limiting
│   │   └── validation.ts # Валидация данных
│   ├── models/           # Модели данных
│   │   ├── User.ts
│   │   └── Order.ts
│   ├── routes/           # Маршруты API
│   │   ├── auth.ts
│   │   ├── orders.ts
│   │   └── analytics.ts
│   └── services/         # Бизнес-логика
│       ├── AuthService.ts
│       └── OrderService.ts
├── app.ts               # Главный файл приложения
├── package.json
└── tsconfig.json
```

## 🔒 Безопасность

- **JWT авторизация** - Защита API endpoints
- **Хеширование паролей** - bcryptjs с salt rounds = 12
- **Rate limiting** - Защита от спама и атак
- **Валидация данных** - Проверка всех входящих данных
- **Helmet** - Безопасные HTTP заголовки
- **CORS** - Контроль доступа между источниками

## 📝 Логирование

Приложение использует Winston для структурированного логирования:

- **Уровни**: error, warn, info, debug
- **Форматы**: JSON для production, простой для development
- **Выходы**: консоль, файлы (error.log, combined.log)

## 🔧 База данных

### Модель данных

#### Users (пользователи)

- `id` - Уникальный идентификатор (CUID)
- `email` - Email адрес (уникальный)
- `passwordHash` - Хешированный пароль
- `createdAt` - Дата создания
- `updatedAt` - Дата обновления

#### Orders (заказы)

- `id` - Уникальный идентификатор (CUID)
- `customerId` - ID клиента (связь с Users)
- `totalAmount` - Общая сумма заказа
- `isBigOrder` - Флаг большого заказа (≥ $10,000)
- `createdAt` - Дата создания
- `updatedAt` - Дата обновления

#### OrderItems (позиции заказа)

- `id` - Уникальный идентификатор (CUID)
- `orderId` - ID заказа (связь с Orders)
- `productId` - ID товара
- `qty` - Количество
- `price` - Цена за единицу

### Команды Prisma

```bash
# Генерация клиента
npm run db:generate

# Создание и применение миграции
npm run db:migrate

# Сброс базы данных
npm run db:reset

# Заполнение тестовыми данными
npm run db:seed

# Prisma Studio (GUI для базы данных)
npm run db:studio
```

## 🚀 Deployment

### Docker

```bash
# Сборка образа
docker build -t order-management-backend .

# Запуск контейнера
docker run -p 3000:3000 order-management-backend
```

### Environment Variables для Production

```env
NODE_ENV=production
PORT=3000
DATABASE_URL=postgresql://user:password@host:5432/database
JWT_SECRET=your-super-secure-secret-key-change-this
JWT_EXPIRES_IN=24h
FRONTEND_URL=https://your-frontend-domain.com
LOG_LEVEL=warn
```

## 📈 Мониторинг

- **Health Check**: `GET /health` - Проверка состояния сервера
- **API Documentation**: `GET /api` - Документация API
- **Логи**: Структурированное логирование всех операций
- **Метрики**: Время выполнения запросов, количество запросов

## 🤝 Разработка

### Линтинг и форматирование

```bash
# Проверка кода
npm run lint

# Автоматическое исправление
npm run lint:fix
```

### Git Hooks

Рекомендуется настроить pre-commit hooks для:

- Линтинга кода
- Запуска тестов
- Проверки типов TypeScript

## 📄 Лицензия

MIT License

---

**Примечание**: Это production-ready API с полным покрытием тестами, безопасностью и мониторингом.

# Admission Compass

MVP-сайт платформы поддержки поступления в университеты (по SIS-репорту).

## Что реализовано

- Аутентификация: регистрация, вход, JWT-сессия
- Профиль пользователя: балл, город, бюджет, язык, специализация
- Поиск университетов с фильтрами
- Сравнение университетов (до 3 одновременно)
- Персональные рекомендации на основе профиля
- Генератор персонального document checklist
- Admission roadmap с дедлайнами
- AI assistant (локальный fallback + опционально OpenAI API)
- Заявка человеку-консультанту
- Система отзывов (verified + unverified)

## Запуск

```bash
npm install
npm run dev
```

Откройте `http://localhost:3000`.

## Опционально: подключить OpenAI

Создайте `.env`:

```bash
OPENAI_API_KEY=your_key
OPENAI_MODEL=gpt-4.1-mini
JWT_SECRET=replace-with-strong-secret
PORT=3000
```

Если `OPENAI_API_KEY` не задан, ассистент работает в rule-based режиме.

## Стек

- Backend: Node.js + Express
- Frontend: Vanilla JS + HTML + CSS
- Хранилище: локальный JSON-файл (`src/data/db.json`)

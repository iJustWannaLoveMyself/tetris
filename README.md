# Тетрис

[![CI/CD](https://github.com/iJustWannaLoveMyself/tetris/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/iJustWannaLoveMyself/tetris/actions/workflows/ci.yml)

**Приложение:** https://ijustwannalovemyself.github.io/tetris/

Тетрис на React и TypeScript: игра с сохранением прогресса и палитры фигур из color.pizza.

## Запуск

Нужен Node.js 22.22 или новее.

```bash
npm ci
npm run dev        # разработка
npm run build      # проверка типов и продакшн-сборка
npm run preview    # просмотр сборки
npm run dev:stub   # разработка с заглушкой API
```

## Проверки

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e   # локально сначала собирает приложение
```

## CI/CD

Конфигурация: [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

- Pull request в `main` и push в `main`: линтер, типы, юнит- и компонентные тесты, сборка, E2E.
- Сборка делается один раз. E2E проверяют именно её, и она же публикуется на GitHub Pages.
- Публикация только после push в `main` и только если прошли все проверки. Иначе на сайте остаётся прежняя версия.
- Публикации выполняются по одной. Перед публикацией проверяется, что коммит всё ещё последний в `main`, поэтому старая сборка не заменит новую.
- При падении E2E в артефактах запуска остаются `e2e-results-*`: HTML-отчёт, трассы, скриншоты и видео.
- SHA опубликованного коммита: https://ijustwannalovemyself.github.io/tetris/version.txt
- Секреты не нужны. `VITE_API_URL` в `.env` — публичный адрес API. Право на запись в Pages есть только у задачи `deploy`.

E2E-тесты подменяют ответы color.pizza, поэтому не зависят от доступности внешнего сервиса.

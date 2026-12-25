# TradeSphere

![TradeSphere architecture — planned system](docs/media/architecture.svg)

**Интеллектуальная торговая платформа / Intelligent commerce platform**

[Русский](#русский) · [English](#english) · [Architecture](docs/ARCHITECTURE.md)

## Русский

TradeSphere — проект автоматизации поиска товаров, сравнения поставщиков, расчёта цен и управления независимыми интернет-магазинами.

### Текущий статус

- [x] Архитектурная документация
- [x] Базовый калькулятор цен
- [x] Исходный код модульных тестов
- [ ] Подтверждённый запуск тестов в CI
- [ ] Аналитика рынка и интеграции поставщиков
- [ ] Административная панель и генератор магазинов
- [ ] Публичное демо

### Быстрый старт

Установите Git и Node.js 22 или новее. Дополнительные npm-пакеты для текущего калькулятора не требуются.

```bash
git clone https://github.com/Genocide12/TradeSphere.git
cd TradeSphere
node --test tests/pricing.test.mjs
```

Пример расчёта:

```bash
node --input-type=module -e "import {quote} from './src/pricing.mjs'; console.log(quote({cost:1200,fixed:400,market:3490,discount:0.1}))"
```

Ожидаемая цена — 3141 ₽, минимальная цена — 2000 ₽. Расчётный вклад после заданных расходов — 1541 ₽. Данные демонстрационные, это не прогноз чистой прибыли.

### Фото и видеоинструкция

Иллюстрация выше показывает планируемую архитектуру, а не работающий интерфейс. Реальные скриншоты и видеоинструкция будут добавлены после появления проверенной сборки. Пока доступна текстовая инструкция выше.

### Безопасность

Не публикуйте ключи API, реальные закупочные условия, персональные данные и закрытые коммерческие правила. Используйте приватную инфраструктуру и секреты окружения. Платные услуги — только с разрешения владельца.

## English

TradeSphere is an early-stage commerce automation project for product research, supplier comparison, pricing and independent storefront management.

**Implemented:** architecture documentation, reference pricing calculator and unit test source. CI execution, live integrations, storefronts and deployment are not yet verified or available.

### Quick start

Install Git and Node.js 22 or newer, then run:

```bash
git clone https://github.com/Genocide12/TradeSphere.git
cd TradeSphere
node --test tests/pricing.test.mjs
```

See the Russian section for a sample pricing command. No additional npm dependencies are needed for the current calculator.

### Screenshots and video

The banner is a conceptual architecture illustration, not a screenshot. Actual UI screenshots and a video walkthrough are pending a verified application build.

### Security

Keep credentials, customer records and confidential business policies outside the public repository. Use synthetic fixtures for demos. No paid services without owner approval.

## Repository structure

- `src/pricing.mjs` — reference pricing calculator
- `tests/pricing.test.mjs` — unit tests
- `docs/ARCHITECTURE.md` — architecture and roadmap
- `docs/media/` — documentation visuals

## License

No license has been selected yet.

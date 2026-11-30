# Тесты и деплой фронтенда

Все команды выполняются из `hw/hw-6-deploy/code/frontend`.

```sh
npm ci
npm start
```

## Тесты

```sh
npm test
npm run test:watch
npm run test:coverage
```

Для первого запуска на практике можно выполнить только простой тест: `npm test -- sum.test.js`.
Затем запустить тесты приложения: `npm test -- todos.test.js`.

Jest использует `babel-jest` и настройки `.babelrc` для преобразования `import/export`.
Пресет Babel включён только в окружении `test`, чтобы настройки для Node.js не влияли на браузерную сборку Parcel.
Окружение `jest-environment-jsdom` предоставляет `document` и события DOM, а `jest.fn()` заменяет обработчики завершения и удаления задач.
Тесты импортируют модуль UI напрямую, поэтому запускать бэкенд и мокать сетевые запросы не нужно.

`groupTodos` сохраняет поведение предыдущей практики: все задачи, включая завершённые, попадают в одну группу со скрытым заголовком.
Тесты проверяют эту группировку, рендеринг групп и карточек, состояния чекбоксов и передачу id задачи в обработчики кликов.

## GitHub Pages

```sh
npm run build
npm run deploy
```

HTML-точки входа перечислены в поле `source` в `package.json`.
Сборка использует `--public-url ./`, поэтому ссылки на ресурсы работают в подкаталоге репозитория на GitHub Pages.
Скрипт `deploy` очищает `dist`, собирает приложение и публикует содержимое `dist` в ветку `gh-pages` репозитория `origin`.
Для публикации нужен доступ к репозиторию на запись через Git.

После первого деплоя в GitHub откройте **Settings → Pages** и выберите **Deploy from a branch → gh-pages → / (root)**.
После завершения публикации ссылка на сайт появится на этой же странице.

GitHub Pages размещает только статику. Бэкенд скопирован вместе с проектом, но этой командой не публикуется.
В `src/scripts/api/index.js` сохранён адрес `http://localhost:3000/api` из предыдущей практики.
Для работы с задачами на публичном сайте нужно отдельно разместить бэкенд с HTTPS, заменить `API_URL` на его адрес и заново выполнить деплой.

Документация: [Jest](https://jestjs.io/docs/getting-started), [GitHub Pages Quickstart](https://docs.github.com/en/pages/quickstart), [gh-pages](https://github.com/tschaub/gh-pages), [точки входа Parcel](https://parceljs.org/features/targets/#entries).

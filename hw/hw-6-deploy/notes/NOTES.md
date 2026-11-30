# Практика №6. Деплой и тесты

На практике №5 **Todo Today** научился получать и изменять задачи через HTTP API. Теперь проверим отдельные функции автоматически и опубликуем собранный фронтенд в интернете.

На этой практике:

- подключим Jest, Babel и окружение DOM;
- начнём с теста сложения, затем проверим группировку задач, разметку и клики;
- соберём проект Parcel и опубликуем его через `gh-pages` на GitHub Pages;
- разберём альтернативный деплой на Vercel и границу между публикацией фронтенда и бэкенда.

## Что понадобится

- Исходный фронтенд практики №5: `hw/hw-5-backend/code/frontend`.
- Готовое решение для сверки: `hw/hw-6-deploy/code/frontend`.
- Node.js и npm, Git, браузер с DevTools, GitHub-репозиторий с правом записи и доступом к **Settings → Pages**.

Для лайвкодинга продолжим копию работы №5 в папке №6; предыдущую работу сохраним. Переносим исходники и файлы npm, без `node_modules`, `.parcel-cache` и `dist`. Бэкенд в `code/backend` уже готов и на этом занятии не меняется. Все пути `src/...` ниже относятся к фронтенду.

В рабочей копии из корня репозитория выполним:

```bash
cd hw/hw-6-deploy/code/frontend
npm ci
```

Затем последовательно добавим зависимости и файлы. Если открыли готовое решение №6, настройки и тесты в нём уже есть: после `npm ci` можно сразу выполнять команды проверки.

Для тестов сервер и Parcel запускать не нужно. Для ручной проверки локального приложения используем два отдельных терминала, каждый открываем в корне репозитория:

```bash
cd hw/hw-6-deploy/code/backend
npm ci
npm run dev
```

```bash
cd hw/hw-6-deploy/code/frontend
npm start
```

Откроем адрес Parcel, обычно `http://localhost:1234`. Учебный API по-прежнему работает на `http://localhost:3000` и намеренно моделирует задержки и случайные ошибки.

## 1. Подключим Jest

### 1.1. Найдём установку с Babel

Откроем [Jest: Getting Started](https://jestjs.io/docs/getting-started), посмотрим первый тест и раздел **Using Babel**. В нашем проекте используются `import/export`; сохраним этот синтаксис и будем преобразовывать модули для запуска тестов через `babel-jest`.

Из папки фронтенда установим инструменты:

```bash
npm install --save-dev jest @babel/core @babel/preset-env babel-jest jsdom jest-environment-jsdom
```

Jest находит и запускает тесты. Babel преобразует JavaScript, а `babel-jest` подключает его к Jest. `jsdom` реализует окружение DOM, `jest-environment-jsdom` подключает его как среду теста. Отдельный `new JSDOM()` в наших тестах не требуется.

`--save-dev` сохраняет инструменты в `devDependencies`. Они нужны для разработки и проверок; тесты не становятся точкой входа приложения. npm обновляет `package-lock.json` автоматически, вручную его не переписываем. В готовом решении зафиксирован набор зависимостей, поэтому `npm ci` воспроизводит именно его.

### 1.2. Создадим `.babelrc`

Рядом с `package.json` создадим `.babelrc`:

```json
{
    "env": {
        "test": {
            "presets": [
                ["@babel/preset-env", { "targets": { "node": "current" } }]
            ]
        }
    }
}
```

Настройки пресета включены только для окружения `test`: Jest задаёт его при обычном запуске. `node: "current"` означает Node.js, которым сейчас запущены тесты. Так настройки для тестов не навязывают браузерной сборке Parcel целевую платформу Node.js. В документации Jest показан `babel.config.js`; здесь используем `.babelrc`, как в готовом проекте.

### 1.3. Создадим `jest.config.js`

```js
module.exports = {
    testEnvironment: 'jsdom',
    roots: ['<rootDir>/src'],
    transform: {
        '^.+\\.js$': 'babel-jest'
    },
    clearMocks: true
};
```

- `testEnvironment: 'jsdom'` предоставляет `window`, `document` и события DOM.
- `roots` ограничивает поиск папкой `src`; `<rootDir>` здесь — папка фронтенда.
- `transform` направляет `.js` в `babel-jest`. Двойной `\\` в строке нужен, чтобы регулярное выражение получило экранированную точку.
- `clearMocks` очищает историю вызовов моков перед каждым тестом; это не очистка HTML страницы.

Конфиг экспортируется через `module.exports`: в `package.json` проекта нет `"type": "module"`. Это не мешает использовать `import/export` в тестируемых файлах благодаря Babel. Подробнее — [настройки Jest](https://jestjs.io/docs/configuration).

### 1.4. Добавим команды npm

На этом этапе заменим объект `scripts` в `package.json` следующим. Команды Parcel пока сохраняем из №5:

```json
{
    "start": "parcel ./src/pages/*.html",
    "build": "parcel build ./src/pages/*.html",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
}
```

`npm test` делает один прогон. `test:watch` оставляет Jest работать и повторять проверки при изменениях; для выхода нажмём `q`. `test:coverage` добавляет отчёт о покрытии. Сам по себе высокий процент не доказывает правильность поведения: нужны содержательные проверки. Первый запуск сделаем после создания тестового файла.

## 2. Напишем первый тест

Создадим папку `src/__tests__`. Простой пример позволит отдельно проверить настройку инструментов, прежде чем переходить к DOM.

`src/scripts/sum.js`:

```js
export const sum = (a, b) => a + b;
```

`src/__tests__/sum.test.js`:

```js
import { sum } from '../scripts/sum';

test('складывает два числа', () => {
    expect(sum(1, 2)).toBe(3);
});
```

Относительный импорт идёт из `__tests__` в соседнюю папку `scripts`. Сам `sum.js` в браузерную точку входа не подключаем: это отдельный учебный модуль.

```bash
npm test -- sum.test.js
```

Получим `PASS` и один успешный тест. Временно поменяем ожидаемое `3` на `4`, запустим ещё раз и посмотрим `Expected` и `Received`. Затем обязательно вернём `3` и получим успешный прогон. Так убедимся, что проверка действительно обнаруживает несовпадение.

`test()` описывает сценарий, callback выполняет проверку. `expect()` получает фактическое значение, а метод после него задаёт ожидание. Эти методы называют **матчерами**; полный список «экспектов» находится в [Jest: Expect](https://jestjs.io/docs/expect).

| Матчер | Что будем проверять |
| --- | --- |
| `toBe(value)` | Точное значение числа, строки или boolean |
| `toEqual(value)` | Содержимое массивов и объектов |
| `toHaveLength(number)` | Количество элементов |
| `toBeNull()` / `.not.toBeNull()` | Отсутствие / наличие найденного DOM-элемента |
| `toHaveBeenCalledTimes(number)` | Сколько раз вызвали мок |
| `toHaveBeenCalledWith(value)` | С какими аргументами вызвали мок |
| `.not.toHaveBeenCalled()` | Обработчик ещё не вызывали |

Для двух отдельно созданных массивов используем `toEqual`: у них может совпадать содержимое, хотя это разные объекты.

## 3. Проверим задачи

### 3.1. Уточним контракт `groupTodos()`

В `src/scripts/ui/todo.js` функция уже объединяет все задачи в одну группу `active` со скрытым заголовком. Завершённые задачи остаются в ней и сохраняют порядок. Деления на активные и завершённые здесь нет.

В №5 комментарий обещал две группы, хотя реализация возвращала одну. В №6 исправлен только JSDoc; исполняемый код функции прежний. Итоговый фрагмент:

```js
/**
 * Функция для объединения всех todo-карточек в одну группу
 * @param {Array<Object>} todos - Массив всех todo-карточек
 * @returns {Array<Object>} - Массив с одной группой со скрытым заголовком
 */
export const groupTodos = (todos) => {
    const activeGroup = {
        id: 'active',
        title: 'Active',
        headless: true,
        todos
    };

    return [activeGroup];
};
```

Создадим `src/__tests__/todos.test.js` и сначала запишем импорт и тесты группировки:

```js
import { groupTodos, renderTodoGroupList } from '../scripts/ui/todo';

describe('groupTodos', () => {
    test('создаёт группу со скрытым заголовком для пустого списка', () => {
        expect(groupTodos([])).toEqual([
            {
                id: 'active',
                title: 'Active',
                headless: true,
                todos: []
            }
        ]);
    });

    test('сохраняет все задачи и их порядок в одной группе', () => {
        const todos = [
            { id: 1, title: 'Написать тесты', completed: false },
            { id: 2, title: 'Собрать приложение', completed: true },
            { id: 3, title: 'Опубликовать сайт', completed: false }
        ];

        const groups = groupTodos(todos);

        expect(groups).toEqual([
            {
                id: 'active',
                title: 'Active',
                headless: true,
                todos
            }
        ]);
    });

    test('не изменяет исходный массив и задачи', () => {
        const todos = Object.freeze([
            Object.freeze({ id: 1, title: 'Написать тесты', completed: false })
        ]);

        expect(groupTodos(todos)[0].todos).toEqual([
            { id: 1, title: 'Написать тесты', completed: false }
        ]);
    });
});
```

`describe()` объединяет связанные проверки. Первый сценарий фиксирует поведение на пустом входе: возвращается одна пустая группа. Второй включает завершённую задачу, чтобы не потерять её при случайной фильтрации. Третий замораживает массив и объект: попытка изменить их при обработке приведёт к ошибке. Здесь проверяется отсутствие мутации, а не создание глубокой копии: `groupTodos()` кладёт исходный массив в поле `todos`.

```bash
npm test -- todos.test.js
```

Проверка этапа: три теста группировки проходят без браузера и сервера.

### 3.2. Подготовим DOM и моки обработчиков

Добавим ниже второй `describe`, полный код которого приведён в следующем пункте. В его `beforeEach()` перед каждой проверкой создаём минимальный `<main class="todo-list">` и два новых `jest.fn()`. После теста `afterEach()` очищает DOM.

В плане это шаг «мокаем окружение». Здесь у него две части: jsdom предоставляет DOM, а `jest.fn()` заменяет callbacks завершения и удаления. Моки записывают вызовы и аргументы, чтобы мы могли проверить реакцию на клик.

Импортируем `ui/todo` напрямую. Этот модуль создаёт элементы и вызывает переданные обработчики, но не обращается к API. Поэтому мокать `fetch`, создавать `Store`, загружать HTML целиком и запускать бэкенд не требуется. Helper `render()` добавляет результат рендера в подготовленный контейнер и возвращает его для поиска элементов.

### 3.3. Проверим разметку и действия

Допишем в тот же `todos.test.js` весь блок:

```js
describe('renderTodoGroupList', () => {
    let onComplete;
    let onDelete;

    beforeEach(() => {
        // jsdom предоставляет document и имитирует браузерное окружение.
        document.body.innerHTML = '<main class="todo-list"></main>';

        // Вместо запросов к серверу обработчики только записывают вызовы.
        onComplete = jest.fn();
        onDelete = jest.fn();
    });

    afterEach(() => {
        document.body.innerHTML = '';
    });

    const render = (groups, onComplete, onDelete) => {
        const element = renderTodoGroupList(groups, onComplete, onDelete);

        document.querySelector('.todo-list').appendChild(element);

        return element;
    };

    test('возвращает пустой контейнер, если групп нет', () => {
        const element = render([], onComplete, onDelete);

        expect(element.className).toBe('todo-list__groups');
        expect(element.children).toHaveLength(0);
    });

    test('рендерит пустую группу со скрытым заголовком', () => {
        const element = render(groupTodos([]), onComplete, onDelete);
        const group = element.querySelector('#todo-group-active');

        expect(group).not.toBeNull();

        expect(group.querySelector('h2').textContent).toBe('Active');
        expect(group.querySelector('h2').classList.contains('visually-hidden')).toBe(true);

        expect(group.querySelector('.todo-group__todos').children).toHaveLength(0);
    });

    test('рендерит несколько групп с видимыми заголовками в исходном порядке', () => {
        const element = render([
            {
                id: 'first',
                title: 'Первая группа',
                headless: false,
                todos: [{ id: 1, title: 'Первая задача', completed: false }]
            },
            {
                id: 'second',
                title: 'Вторая группа',
                headless: false,
                todos: [{ id: 2, title: 'Вторая задача', completed: true }]
            }
        ], onComplete, onDelete);

        expect(Array.from(element.children, group => group.id)).toEqual([
            'todo-group-first',
            'todo-group-second'
        ]);

        expect(Array.from(element.querySelectorAll('h2'), title => title.textContent)).toEqual([
            'Первая группа',
            'Вторая группа'
        ]);

        expect(element.querySelectorAll('h2.visually-hidden')).toHaveLength(0);

        expect(element.querySelector('#todo-group-first #todo-1')).not.toBeNull();
        expect(element.querySelector('#todo-group-second #todo-2')).not.toBeNull();
    });

    test('показывает заголовки задач и состояние чекбоксов', () => {
        const todos = [
            { id: 1, title: 'Написать тесты', completed: false },
            { id: 2, title: 'Собрать приложение', completed: true }
        ];

        const element = render(groupTodos(todos), onComplete, onDelete);
        const cards = element.querySelectorAll('.todo');

        expect(cards).toHaveLength(2);

        expect(cards[0].querySelector('span').textContent).toBe('Написать тесты');
        expect(cards[0].querySelector('input').checked).toBe(false);

        expect(cards[1].querySelector('span').textContent).toBe('Собрать приложение');
        expect(cards[1].querySelector('input').checked).toBe(true);

        expect(onComplete).not.toHaveBeenCalled();
        expect(onDelete).not.toHaveBeenCalled();
    });

    test('отображает HTML в заголовке задачи как текст', () => {
        const title = '<img src="invalid" onerror="alert(1)">';

        const element = render(groupTodos([
            { id: 1, title, completed: false }
        ]), onComplete, onDelete);

        expect(element.querySelector('.todo span').textContent).toBe(title);
        expect(element.querySelector('img')).toBeNull();
    });

    test('передаёт id выбранной задачи в обработчик завершения', () => {
        const element = render(groupTodos([
            { id: 1, title: 'Первая задача', completed: false },
            { id: 2, title: 'Вторая задача', completed: false }
        ]), onComplete, onDelete);

        element.querySelector('#todo-2 input').click();

        expect(onComplete).toHaveBeenCalledTimes(1);
        expect(onComplete).toHaveBeenCalledWith(2);

        expect(onDelete).not.toHaveBeenCalled();
    });

    test('передаёт id выбранной задачи в обработчик удаления', () => {
        const element = render(groupTodos([
            { id: 1, title: 'Первая задача', completed: false },
            { id: 2, title: 'Вторая задача', completed: true }
        ]), onComplete, onDelete);
        const button = element.querySelector('#todo-2 button');

        expect(button.getAttribute('aria-label')).toBe('Удалить задачу: Вторая задача');

        button.click();

        expect(onDelete).toHaveBeenCalledTimes(1);
        expect(onDelete).toHaveBeenCalledWith(2);

        expect(onComplete).not.toHaveBeenCalled();
    });
});
```

Здесь семь сценариев:

1. Нет групп — есть пустая оболочка `.todo-list__groups`.
2. Пустая группа от `groupTodos([])` содержит `h2` с классом `visually-hidden` и пустой список.
3. Две явно переданные группы сохраняют порядок, показывают заголовки и содержат свои карточки. `renderTodoGroupList()` умеет больше, чем создаёт текущая `groupTodos()`.
4. Карточки показывают текст и `checked`, но при самом рендере обработчики не вызываются.
5. HTML-подобная строка остаётся текстом: `textContent` не создаёт `<img>`.
6. Клик по чекбоксу второй задачи вызывает только `onComplete(2)` ровно один раз.
7. Кнопка удаления имеет доступное имя и вызывает только `onDelete(2)` ровно один раз.

В этих тестах не используем дополнительные матчеры вроде `toBeInTheDocument()`: они не подключены в проекте. Проверяем обычные DOM-свойства и стандартные ожидания Jest. Наличие класса `visually-hidden` проверяет разметку; реальное визуальное скрытие, CSS, расположение элементов и сеть проверяем отдельно в браузере.

```bash
npm test -- todos.test.js
npm test
npm run test:coverage
```

Проверка этапа: `todos.test.js` содержит десять успешных тестов, вместе с `sum.test.js` — **11 тестов в двух наборах**. Покрытие относится к файлам, попавшим в текущий запуск; HTTP API и весь `Store` эти тесты не проверяют.

## 4. Опубликуем фронтенд на GitHub Pages

### 4.1. Откроем quickstart

GitHub Pages размещает HTML, CSS, JavaScript и другие статические файлы репозитория. Начнём с [официального quickstart](https://docs.github.com/en/pages/quickstart): найдём **Settings → Pages** и выбор источника публикации.

Quickstart показывает отдельный сайт пользователя в репозитории `username.github.io`. Нашему существующему репозиторию такое имя не требуется: сайт проекта обычно имеет адрес `https://username.github.io/repository/`. Реальный URL возьмём из настроек Pages.

Для обычного учебного сценария используем публичный репозиторий. Перед публикацией из фронтенда проверим назначение `origin`:

```bash
git remote -v
```

`gh-pages` отправит сборку в этот репозиторий, даже если команда запущена глубоко во вложенной папке. Если у проекта уже есть сайт Pages, новая публикация обновит его содержимое; для демонстрации подготовим свой учебный репозиторий.

### 4.2. Установим `gh-pages` и настроим сборку

Из папки фронтенда выполним:

```bash
npm install --save-dev gh-pages
```

В `package.json` добавим поле `"source": "./src/pages/*.html"`, заменим `build` и добавим `deploy`. Полный итоговый файл из готового решения:

```json
{
    "name": "hw-6-deploy-frontend",
    "version": "1.0.0",
    "description": "Homework #6. Тестирование и деплой",
    "source": "./src/pages/*.html",
    "scripts": {
        "start": "parcel ./src/pages/*.html",
        "build": "parcel build --public-url ./",
        "deploy": "rm -rf dist && npm run build && gh-pages -d dist",
        "test": "jest",
        "test:watch": "jest --watch",
        "test:coverage": "jest --coverage"
    },
    "devDependencies": {
        "@babel/core": "^7.29.16",
        "@babel/preset-env": "^7.29.14",
        "babel-jest": "^30.5.2",
        "gh-pages": "^6.3.0",
        "jest": "^30.5.2",
        "jest-environment-jsdom": "^30.5.2",
        "jsdom": "^31.0.1",
        "parcel": "^2.16.4"
    }
}
```

Номера версий здесь взяты из решения; при новой установке npm может записать другие совместимые версии. Для точного повторения используем готовый lockfile.

`source` задаёт обе HTML-точки входа, которые раньше перечислялись прямо в команде `build`. Без этого поля сокращённой команде `parcel build --public-url ./` неоткуда взять страницы. `--public-url ./` задаёт относительные пути ресурсов: они подходят для сайта в подкаталоге репозитория. См. [точки входа Parcel](https://parceljs.org/features/targets/#entries).

Разберём `deploy`:

- `rm -rf dist` удаляет старую сборку в текущей папке фронтенда;
- `npm run build` создаёт свежую сборку;
- `gh-pages -d dist` отправляет содержимое `dist` в ветку `gh-pages` репозитория `origin`;
- `&&` запускает следующий шаг только после успешного завершения предыдущего.

Команда записана для POSIX-оболочки, как в macOS/Linux; в Windows можно использовать Git Bash. Настройки ветки и удалённого репозитория описаны в [документации `gh-pages`](https://github.com/tschaub/gh-pages).

Перед публикацией выполним:

```bash
npm test
npm run build
```

Проверка: в `dist` есть `index.html`, `about.html`, CSS, JavaScript и favicon. При деплое HTML окажутся в корне сайта: вложенный путь `hw/hw-6-deploy/code/frontend` в публичный URL не добавляется. Тесты не запускаются автоматически внутри текущего `deploy`, поэтому проверяем их отдельной командой.

### 4.3. Вызовем деплой и включим Pages

```bash
npm run deploy
```

Нужна работающая Git-аутентификация с правом записи в `origin`. Утилита публикует сборку; исходная рабочая ветка остаётся веткой разработки.

1. Откроем репозиторий на GitHub и найдём ветку **gh-pages** в списке веток. В ней должны лежать файлы сборки, включая `index.html` в корне.
2. Откроем **Settings → Pages → Build and deployment**.
3. Для **Source** выберем **Deploy from a branch**.
4. В **Branch** выберем **gh-pages**, папку **/ (root)** и нажмём **Save**.
5. Дождёмся публикации, при необходимости посмотрим её статус во вкладке **Actions**.
6. Вернёмся в **Pages**, откроем появившуюся ссылку на сайт. Если процесс ещё идёт, обновим настройки позже.

Это настройка публикации из ветки, описанная в [руководстве GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Одного появления ветки недостаточно: Pages должен использовать её как источник.

На сайте проверим заголовок и стили, отсутствие `404` у ресурсов в **Network**, затем вручную откроем `about.html` рядом с `index.html`. На странице About ссылки Main/About должны возвращать на соответствующие страницы. При следующем изменении повторяем `npm run deploy`; настройки источника заново выбирать не требуется.

### 4.4. Разделим публикацию страницы и работу API

В текущем `src/scripts/api/index.js` сохранена строка:

```js
const API_URL = 'http://localhost:3000/api';
```

У посетителя `localhost` означает его собственный компьютер. Даже если у преподавателя запущен локальный сервер, другие люди не получат к нему доступ по этому адресу. Поэтому опубликованная страница может успешно загрузить стили и JavaScript, но показать ошибку получения задач.

Ветка `gh-pages` содержит только фронтенд. Express-сервер из `code/backend` этой командой не публикуется. Полноценная работа задач из интернета потребует отдельно разместить API с HTTPS, разрешить обращения с origin сайта в CORS, заменить `API_URL` фактическим адресом и повторить сборку с деплоем. Это следующий этап, которого в текущем решении нет.

В Network отдельно проверяем загрузку файлов сайта и запросы `/api/todos`. Зелёные unit-тесты UI не подтверждают доступность публичного API.

## 5. Альтернатива: Vercel

Vercel может сам получать исходники из Git, собирать фронтенд и публиковать результат. Откроем [Getting started with Vercel](https://vercel.com/docs/getting-started-with-vercel); для этого проекта достаточно пути **Deploy from the dashboard**.

1. Войдём в Vercel, откроем создание проекта, подключим GitHub и импортируем свой репозиторий с исходниками.
2. Для структуры этого учебного репозитория зададим **Root Directory**: `hw/hw-6-deploy/code/frontend`. Если приложение уже находится в корне отдельного репозитория, оставим его корень.
3. Проверим параметры сборки по таблице и нажмём **Deploy**.
4. После успешной сборки откроем выданный URL и проверим ресурсы, About и запросы API. Если ссылка требует входа, проверим настройки доступа к deployment перед сдачей.

| Параметр | Значение для нашего фронтенда |
| --- | --- |
| Framework Preset | `Other`, если выбираем параметры вручную |
| Install Command | `npm ci` при сохранённом `package-lock.json` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Эти параметры задаются относительно Root Directory; Output Directory не должна содержать повторный полный путь. См. [настройку сборки Vercel](https://vercel.com/docs/deployments/configure-a-build).

`npm run deploy` с `gh-pages` для Vercel не используется. После подключения Git изменения в подключённой ветке запускают новые деплои. Для нашего сценария Vercel публикует тот же фронтенд; соседний backend и замена `localhost` автоматически из этих настроек не появляются.

## Итоговая проверка

1. `npm test` — два успешных набора, всего 11 тестов. Временное ожидание `4` из примера сложения убрано.
2. `npm run build` — обе страницы и ресурсы в `dist`.
3. GitHub Pages использует `gh-pages` и `/ (root)`, ссылка открывается из интернета; у Vercel правильно выбраны корень, команда и `dist`.
4. На публичной странице видны оформление и заголовок, About открывается, ресурсы не отвечают `404`.
5. Для задач проверяем фактический адрес API и сервер отдельно. С текущим `localhost` публичная работа с задачами не обеспечена.

## Если что-то не работает

**`jest: command not found` или не найдено окружение jsdom.** Проверим папку терминала и установку `devDependencies`: для готового решения выполним `npm ci`, для стартовой копии — команды установки из разделов 1 и 4.

**`Cannot use import statement outside a module`.** Проверим `.babelrc`, `transform` и наличие `babel-jest`. Файл конфигурации должен лежать рядом с `package.json` фронтенда.

**`document is not defined`.** Проверим `testEnvironment: 'jsdom'` и установленный `jest-environment-jsdom`.

**`appendChild` вызывается у `null`.** В `beforeEach()` должен создаваться `.todo-list`; подготовку DOM нельзя оставлять только в другом тесте.

**Тест ожидает две группы.** Сверим контракт: текущая `groupTodos()` всегда возвращает одну группу, включая пустой вход и завершённые задачи.

**В watch-режиме не прогоняются все тесты.** Нажмём `a` или выйдем через `q` и выполним `npm test`.

**Parcel не видит точки входа.** Проверим поле `source` в `package.json` и запуск из `code/frontend`.

**`rm` не распознаётся.** Запустим команду деплоя в Git Bash либо другой POSIX-оболочке, соответствующей приведённому скрипту.

**Деплой завершился ошибкой Git.** Проверим `git remote -v`, доступ на запись и аутентификацию; успешная локальная сборка ещё не означает успешный push.

**Pages отвечает `404` или показывает прежнюю страницу.** Проверим ветку `gh-pages`, файл `index.html` в её корне, источник Pages и статус публикации в Actions. Возьмём URL из Settings, затем обновим страницу без кеша.

**HTML загрузился, CSS/JS отвечают `404`.** Проверим `--public-url ./`, свежую сборку и публикацию содержимого `dist`, а не папки исходников.

**Страница видна, задачи не загружаются.** В Network посмотрим URL API. `localhost` у посетителя не ведёт к серверу автора; для публичного API отдельно проверим HTTPS, доступность и CORS. Учебный локальный `500` также может быть намеренным случайным отказом.

**Vercel не находит `package.json` или `dist`.** Проверим Root Directory и относительный Output Directory по таблице выше.

## Что изменилось в проекте

Добавлены `.babelrc`, `jest.config.js`, `sum.js`, `sum.test.js` и `todos.test.js`; изменены npm-команды и метаданные пакета, уточнён JSDoc `groupTodos()`. В HTML, CSS и исполняемой логике приложения изменений нет. `Store`, API, голосовой ввод, прокрутка и backend сохранены из №5. Новых UI-состояний эта практика не добавляет.

README задания формулирует результат как ссылку на приложение из интернета; тесты дополнительно входят в план занятия. Новый `code/frontend/README.md` кратко перечисляет команды и ограничение `localhost`. Конспект №5 остаётся в своей работе; для №6 создаём этот новый документ. Зависимости, кеши, lockfile и `dist` не разбираем построчно.

Готовый код для сверки:

- [`.babelrc`](../code/frontend/.babelrc)
- [`jest.config.js`](../code/frontend/jest.config.js)
- [`sum.js`](../code/frontend/src/scripts/sum.js) и [`sum.test.js`](../code/frontend/src/__tests__/sum.test.js)
- [`todos.test.js`](../code/frontend/src/__tests__/todos.test.js)
- [`ui/todo.js`](../code/frontend/src/scripts/ui/todo.js)
- [`package.json`](../code/frontend/package.json)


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

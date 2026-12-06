const API_URL = 'http://localhost:8000';

class Feedback {
    constructor(name, email, album, message, consent) {
        this.name = name;
        this.email = email;
        this.album = album;
        this.message = message;
        this.consent = consent;
    }
}

const feedbackForm = document.getElementById('feedback-form');

if (feedbackForm) {
    const result = document.getElementById('result');
    const submitButton = feedbackForm.querySelector('button[type="submit"]');

    // Правила проверки каждого поля
    const rules = {
        name: input => input.value.trim() ? '' : 'Введите имя.',
        email: input => input.validity.valid ? '' : 'Введите электронную почту в формате name@example.ru.',
        album: input => input.value ? '' : 'Выберите альбом.',
        message: input => input.value.trim() ? '' : 'Напишите сообщение.',
        consent: input => input.checked ? '' : 'Подтвердите согласие на обработку данных.'
    };

    const fields = Object.keys(rules).map(name => feedbackForm.elements[name]);

    function validateField(input) {
        const error = rules[input.name](input);
        const hint = document.getElementById(`${input.id}-hint`);

        hint.textContent = error;
        input.setAttribute('aria-invalid', Boolean(error));

        return error === '';
    }

    // Динамическая валидация в процессе работы с полями
    for (const input of fields) {
        const eventName = input.name === 'album' || input.name === 'consent'
            ? 'change'
            : 'input';

        input.addEventListener(eventName, () => validateField(input));
    }

    // Проверка и отправка формы через POST-запрос
    feedbackForm.addEventListener('submit', async event => {
        event.preventDefault();

        if (submitButton.disabled) return;

        result.textContent = '';

        const invalidFields = fields.filter(input => !validateField(input));

        if (invalidFields.length > 0) {
            invalidFields[0].focus();
            result.textContent = 'Исправьте ошибки в форме.';
            return;
        }

        const { name, email, album, message, consent } = feedbackForm.elements;
        const feedback = new Feedback(
            name.value.trim(),
            email.value.trim(),
            album.value,
            message.value.trim(),
            consent.checked
        );

        submitButton.disabled = true;
        result.textContent = 'Отправляем сообщение…';

        try {
            const response = await fetch(`${API_URL}/feedback`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(feedback)
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            feedbackForm.reset();
            fields.forEach(input => input.removeAttribute('aria-invalid'));
            result.textContent = 'Сообщение отправлено.';
        } catch {
            result.textContent = 'Не удалось отправить сообщение. Проверьте, запущен ли сервер.';
        } finally {
            submitButton.disabled = false;
        }
    });
}

const discographyBody = document.getElementById('albums');

if (discographyBody) {
    const status = document.getElementById('albums-status');

    // Асинхронно загружает список альбомов и перерисовывает таблицу
    async function loadDiscography() {
        try {
            const response = await fetch(`${API_URL}/albums`, {
                cache: 'no-store'
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const { data: albums } = await response.json();

            const rows = albums.map(item => {
                const row = document.createElement('tr');
                const values = [item.title, item.year, item.label, item.song];
                const alignments = ['left', 'center', 'center', 'right'];

                values.forEach((value, index) => {
                    const cell = row.insertCell();
                    cell.className = `table__cell table__cell--${alignments[index]}`;
                    cell.textContent = value;
                });

                return row;
            });

            discographyBody.replaceChildren(...rows);
            status.textContent = `Данные обновлены в ${new Date().toLocaleTimeString('ru-RU')}`;
        } catch {
            status.textContent = 'Не удалось обновить таблицу. Показаны последние доступные данные.';
        }
    }

    // Первый запрос при загрузке страницы и периодическое обновление раз в 5 минут
    loadDiscography();
    setInterval(loadDiscography, 5 * 60 * 1000);
}
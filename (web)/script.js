document.addEventListener('DOMContentLoaded', function () {
    var names = ['Ольга', 'Андрій', 'Марія', 'Тарас'];
    var colors = ['green', 'orange', 'blue', 'pink'];
    var startPoints = [1240, 985, 870, 640];
    var rooms = ['Кухня', 'Вітальня', 'Ванна', 'Балкон'];
    var me = 0;
    var month = new Date(2026, 11, 1);

    var data = null;
    try {
        data = JSON.parse(localStorage.getItem('flatwars'));
    } catch (error) {
        data = null;
    }
    if (!data || !Array.isArray(data.tasks) || !Array.isArray(data.expenses) || !Array.isArray(data.events)) {
        data = {
            tasks: [
                { title: 'Прибрати кухню', room: 'Кухня', who: 1, points: 25, status: 'нове', yes: [], no: [], again: false },
                { title: 'Пропилососити', room: 'Вітальня', who: 2, points: 20, status: 'нове', yes: [], no: [], again: false },
                { title: 'Помити ванну', room: 'Ванна', who: 0, points: 30, status: 'нове', yes: [], no: [], again: false },
                { title: 'Полити квіти', room: 'Балкон', who: 3, points: 10, status: 'нове', yes: [], no: [], again: false }
            ],
            expenses: [
                { title: 'Продукти', sum: 1240, who: 0 },
                { title: 'Комуналка', sum: 860, who: 1 },
                { title: 'Миючі засоби', sum: 415, who: 3 }
            ],
            events: [
                { title: 'Прибирання', date: '2026-12-20' },
                { title: 'Оплата інтернету', date: '2026-12-22' }
            ]
        };
    }

    function save() {
        localStorage.setItem('flatwars', JSON.stringify(data));
    }

    function safe(text) {
        return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function money(sum) {
        return Math.round(sum * 100) / 100 + ' ₴';
    }

    function setSubtitle(selector, text) {
        document.querySelectorAll(selector).forEach(function (el) {
            el.parentElement.querySelector('.section-subtitle').textContent = text;
        });
    }

    function askText(question) {
        return (prompt(question) || '').trim().slice(0, 40);
    }

    function isDate(text) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
        var d = new Date(text + 'T00:00:00Z');
        return !isNaN(d) && d.toISOString().slice(0, 10) === text;
    }

    function getPoints(i) {
        var sum = startPoints[i];
        data.tasks.forEach(function (t) {
            if (t.who === i && t.status === 'виконано') sum += t.points;
        });
        return sum;
    }

    function getBalance(i) {
        var total = 0;
        var paid = 0;
        data.expenses.forEach(function (e) {
            total += e.sum;
            if (e.who === i) paid += e.sum;
        });
        return paid - total / 4;
    }

    function setHtml(selector, html) {
        document.querySelectorAll(selector).forEach(function (el) {
            el.innerHTML = html;
        });
    }

    function avatar(i) {
        return '<div class="avatar avatar-' + colors[i] + '">' + names[i][0] + '</div>';
    }

    function button(action, id, text) {
        return '<button class="btn-primary" data-action="' + action + '" data-id="' + id + '">' + text + '</button>';
    }

    function showTasks() {
        var html = '';
        data.tasks.forEach(function (t, i) {
            var buttons = '';
            if (t.status === 'нове' && t.who === me) {
                buttons = button('done', i, 'Я зробив');
            }
            var voted = t.yes.includes(me) || t.no.includes(me);
            if (t.status === 'на перевірці' && t.who !== me && !voted) {
                buttons = button('yes', i, 'Підтвердити') + button('no', i, 'Оскаржити');
            }
            if (t.status === 'відхилено' && t.who === me && !t.again) {
                buttons = button('again', i, 'Голосувати ще раз');
            }
            html += '<div class="task-card"><div class="task-left">' + avatar(t.who) +
                '<div><div class="task-title">' + safe(t.title) + '</div>' +
                '<div class="task-meta">' + t.room + ' · ' + names[t.who] + ' · ' + t.status +
                ' · за: ' + t.yes.length + ', проти: ' + t.no.length +
                (t.reason ? ' · причина: ' + safe(t.reason) : '') + '</div></div></div>' +
                '<div class="task-right">' + buttons + '<div class="points-badge">' + t.points + ' балів</div></div></div>';
        });
        setHtml('.task-list', html);
        var done = data.tasks.filter(function (t) { return t.status === 'виконано'; }).length;
        setSubtitle('.task-list', 'Виконано ' + done + ' з ' + data.tasks.length);
    }

    function showPeople() {
        var cards = '';
        var rating = '';
        var order = [0, 1, 2, 3].sort(function (a, b) {
            return getPoints(b) - getPoints(a);
        });

        names.forEach(function (name, i) {
            var medal = getPoints(i) >= 1000 ? ' 🏆' : '';
            cards += '<div class="roommate-card"><div class="roommate-top">' + avatar(i) +
                '<div class="roommate-name">' + name + medal + '</div></div>' +
                '<div class="roommate-bottom"><div class="roommate-points">' + getPoints(i) + ' балів</div>' +
                '<div>' + money(getBalance(i)) + '</div></div></div>';
        });

        order.forEach(function (i, place) {
            rating += '<div class="rating-card"><div class="rank-badge">' + (place + 1) + '</div>' + avatar(i) +
                '<div class="rating-center">' + names[i] + '</div>' +
                '<div class="score-val">' + getPoints(i) + '</div></div>';
        });

        setHtml('.roommates-grid', cards);
        setHtml('.rating-list', rating);
        var icon = document.querySelector('.user-profile .avatar');
        icon.className = 'avatar avatar-' + colors[me];
        icon.textContent = names[me][0];
        document.querySelector('.user-name').textContent = names[me];
        document.querySelector('.user-points').textContent = getPoints(me) + ' балів';
    }

    function showExpenses() {
        var html = '';
        data.expenses.forEach(function (e, i) {
            html += '<div class="expense-card"><div><div class="expense-title">' + safe(e.title) + '</div>' +
                '<div class="expense-meta">платив(ла) ' + names[e.who] + '</div></div>' +
                '<div class="expense-right"><div class="expense-amount">' + money(e.sum) + '</div>' +
                (e.who === me ? button('delete', i, 'Видалити') : '') + '</div></div>';
        });
        setHtml('.expense-list', html);
        var total = 0;
        data.expenses.forEach(function (e) { total += e.sum; });
        setSubtitle('.expense-list', 'Разом: ' + money(total));
    }

    function showStats() {
        var done = data.tasks.filter(function (t) { return t.status === 'виконано'; }).length;
        var total = 0;
        data.expenses.forEach(function (e) { total += e.sum; });
        var percent = Math.round(done / data.tasks.length * 100);

        setHtml('.stats-grid',
            '<div class="stat-card"><div class="stat-value">4</div><div class="stat-title">Сусіди</div></div>' +
            '<div class="stat-card"><div class="stat-value">' + done + '/' + data.tasks.length + '</div><div class="stat-title">Завдання</div></div>' +
            '<div class="stat-card"><div class="stat-value">' + money(total) + '</div><div class="stat-title">Витрати</div></div>');

        setHtml('.progress-card',
            '<div class="progress-top"><span>Прогрес</span><span>' + percent + '%</span></div>' +
            '<div class="progress-bar"><div class="progress-fill" style="width:' + percent + '%"></div></div>');

        var html = '';
        rooms.forEach(function (room) {
            var dirty = data.tasks.some(function (t) { return t.room === room && t.status !== 'виконано'; });
            html += '<div class="stat-card"><div class="stat-title">' + room + '</div>' +
                '<div class="stat-desc">' + (dirty ? 'треба прибрати' : 'чисто') + '</div></div>';
        });
        document.getElementById('rooms').innerHTML = html;
    }

    function showCalendar() {
        var year = month.getFullYear();
        var m = month.getMonth();
        var days = new Date(year, m + 1, 0).getDate();
        var empty = (month.getDay() + 6) % 7;
        var html = '';

        for (var i = 0; i < empty; i++) {
            html += '<div class="cal-cell"></div>';
        }
        for (var d = 1; d <= days; d++) {
            var date = year + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
            html += '<div class="cal-cell"><span class="day-num">' + d + '</span>';
            data.events.forEach(function (ev) {
                if (ev.date === date) html += '<div class="cal-event event-green">' + safe(ev.title) + '</div>';
            });
            html += '</div>';
        }

        var title = month.toLocaleDateString('uk-UA', { month: 'long', year: 'numeric' });
        setHtml('.calendar-grid', html);
        setHtml('.cal-month-box', title);
        setHtml('.cal-badge-right', title);
        setHtml('.cal-year-select', '<option>' + year + '</option>');
        var prefix = year + '-' + String(m + 1).padStart(2, '0');
        var count = data.events.filter(function (ev) { return ev.date.startsWith(prefix); }).length;
        setSubtitle('.calendar-legend', title + ' · подій: ' + count);
    }

    function showAll() {
        showTasks();
        showPeople();
        showExpenses();
        showStats();
        showCalendar();
        save();
    }

    function vote(task, isYes) {
        if (task.status !== 'на перевірці' || task.who === me) return;
        if (task.yes.includes(me) || task.no.includes(me)) return;
        if (isYes) {
            task.yes.push(me);
        } else {
            var reason = askText('Чому оскаржуєш?');
            if (!reason) return;
            task.reason = reason;
            task.no.push(me);
        }
        if (task.yes.length === 2) task.status = 'виконано';
        if (task.no.length === 2) task.status = 'відхилено';
    }

    var options = '';
    names.forEach(function (name, i) {
        options += '<option value="' + i + '">' + name + '</option>';
    });
    document.querySelector('.sidebar-bottom').insertAdjacentHTML('afterbegin', '<p>Хто зараз:</p><select id="user">' + options + '</select>');
    document.querySelector('#tab-apartment .page-header').insertAdjacentHTML('afterend', '<div id="rooms" class="section-block" style="display:flex;gap:16px"></div>');

    document.querySelector('#tab-tasks .section-header').insertAdjacentHTML('beforeend', button('newtask', 0, '+ Додати завдання'));

    document.getElementById('user').addEventListener('change', function (e) {
        me = Number(e.target.value);
        showAll();
    });

    var navButtons = document.querySelectorAll('.nav-item');
    navButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            navButtons.forEach(function (b) { b.classList.remove('active'); });
            document.querySelectorAll('.tab-section').forEach(function (s) { s.classList.remove('active'); });
            btn.classList.add('active');
            document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
        });
    });

    document.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn) return;
        var action = btn.dataset.action;
        var id = Number(btn.dataset.id);
        var task = data.tasks[id];

        if (action === 'done' && task.status === 'нове' && task.who === me) task.status = 'на перевірці';
        if (action === 'yes') vote(task, true);
        if (action === 'no') vote(task, false);
        if (action === 'again' && task.status === 'відхилено' && task.who === me && !task.again) {
            task.status = 'на перевірці';
            task.again = true;
            task.yes = [];
            task.no = [];
        }
        if (action === 'delete' && data.expenses[id].who === me && confirm('Видалити витрату?')) {
            data.expenses.splice(id, 1);
        }
        if (action === 'newtask') {
            var taskName = askText('Назва завдання:');
            var room = Number(prompt('Кімната: 1 Кухня, 2 Вітальня, 3 Ванна, 4 Балкон')) - 1;
            if (taskName && rooms[room]) {
                data.tasks.push({ title: taskName, room: rooms[room], who: me, points: 10, status: 'нове', yes: [], no: [], again: false });
            } else {
                alert('Потрібна назва і номер кімнати від 1 до 4');
            }
        }

        if (btn.textContent.includes('витрату')) {
            var title = askText('Назва витрати:');
            var sum = Number((prompt('Сума:') || '').replace(',', '.'));
            if (title && sum >= 0.01 && sum <= 100000) {
                data.expenses.push({ title: title, sum: Math.round(sum * 100) / 100, who: me });
            } else {
                alert('Потрібна назва і сума від 0.01 до 100000');
            }
        }
        if (btn.textContent.includes('подію')) {
            var name = askText('Назва події:');
            var date = askText('Дата (наприклад 2026-12-25):');
            if (name && isDate(date)) {
                data.events.push({ title: name, date: date });
            } else {
                alert('Потрібна назва і дата у форматі РРРР-ММ-ДД');
            }
        }
        if (btn.textContent === '<') month.setMonth(month.getMonth() - 1);
        if (btn.textContent === '>') month.setMonth(month.getMonth() + 1);

        showAll();
    });

    showAll();
});
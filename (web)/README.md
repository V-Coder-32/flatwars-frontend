# FlatWars — MCP `flat_api`

## Вміст
- `flat_api.py` — MCP-сервер stdio з tools `list_chores` і `calculate_points`.
- `data/flatwars_data.json` — дані, скопійовані з початкового fallback-стану `script.js`.
- `tests/test_flat_api.py` — тести інструментів та граничних випадків.
- `skills/SKILL.md` — Skill для агента.
- `TEST_REPORT.md` — результати фактичного запуску тестів.

## Вимоги
Python 3.10+; зовнішні Python-залежності не потрібні.

## Запуск
```bash
python flat_api.py
```
Сервер працює через stdio. Підключайте його у MCP-клієнті як локальний процес, передаючи команду `python` та абсолютний шлях до `flat_api.py`. Приклад конфігурації для клієнта, який підтримує `mcpServers`:
```json
{
  "mcpServers": {
    "flat_api": {
      "command": "python",
      "args": ["C:/шлях/до/flatwars_frontend_deliverable/flat_api.py"]
    }
  }
}
```
На Windows за потреби використайте `py` замість `python`. Шлях має бути абсолютним. Не додавайте діагностичні `print()` у stdout — це канал MCP.

## Вказати інший файл даних
За замовчуванням використовується `data/flatwars_data.json`. Можна задати `FLATWARS_DATA_PATH`:
```powershell
$env:FLATWARS_DATA_PATH = "C:\\шлях\\до\\flatwars_data.json"
python flat_api.py
```

## Тестування
```bash
python -m unittest discover -s tests -v
```

## Межа поточної інтеграції
Наданий сайт зберігає актуальні зміни у `localStorage['flatwars']`. MCP stdio-процес не може самостійно прочитати localStorage іншого процесу браузера. JSON-файл у цьому пакеті є знімком початкових даних `script.js`, а не автоматично синхронізованою базою. Для актуального стану експортуйте localStorage в JSON перед роботою агента. Для live-синхронізації команда має погодити окремий локальний HTTP API або спільне сховище.

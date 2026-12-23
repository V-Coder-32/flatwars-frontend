from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path
from typing import Any

NAMES = ["Ольга", "Андрій", "Марія", "Тарас"]
START_POINTS = [1240, 985, 870, 640]
VALID_STATUSES = {"нове", "на перевірці", "відхилено", "виконано"}
DEFAULT_DATA_PATH = Path(__file__).resolve().parent / "data" / "flatwars_data.json"


class FlatApiError(ValueError):
    pass


def _load_data() -> dict[str, Any]:
    path = Path(os.environ.get("FLATWARS_DATA_PATH", str(DEFAULT_DATA_PATH)))
    try:
        with path.open("r", encoding="utf-8") as file:
            data = json.load(file)
    except FileNotFoundError as exc:
        raise FlatApiError(
            f"Не знайдено файл даних FlatWars: {path}. "
            "Експортуйте localStorage['flatwars'] у цей JSON-файл."
        ) from exc
    except json.JSONDecodeError as exc:
        raise FlatApiError(f"Файл даних містить некоректний JSON: {exc}") from exc

    if not isinstance(data, dict) or not isinstance(data.get("tasks"), list):
        raise FlatApiError("Структура даних некоректна: очікується об'єкт із масивом tasks.")
    return data


def _validate_task(task: Any, index: int) -> None:
    if not isinstance(task, dict):
        raise FlatApiError(f"Завдання з індексом {index} має бути об'єктом.")
    if not isinstance(task.get("title"), str) or not task["title"].strip():
        raise FlatApiError(f"Завдання з індексом {index}: поле title має бути непорожнім рядком.")
    if not isinstance(task.get("room"), str) or not task["room"].strip():
        raise FlatApiError(f"Завдання з індексом {index}: поле room має бути непорожнім рядком.")
    who = task.get("who")
    if isinstance(who, bool) or not isinstance(who, int) or not 0 <= who < len(NAMES):
        raise FlatApiError(f"Завдання з індексом {index}: who має бути числом від 0 до {len(NAMES)-1}.")
    points = task.get("points")
    if isinstance(points, bool) or not isinstance(points, (int, float)) or not math.isfinite(points) or points < 0:
        raise FlatApiError(f"Завдання з індексом {index}: points має бути невід'ємним числом.")
    status = task.get("status")
    if not isinstance(status, str) or status not in VALID_STATUSES:
        raise FlatApiError(f"Завдання з індексом {index}: невідомий статус {status!r}.")


def list_chores(status: str | None = None) -> list[dict[str, Any]]:
    if status is not None and not isinstance(status, str):
        raise FlatApiError("Аргумент status має бути рядком або null.")
    if status is not None:
        status = status.strip()
        if status and status != "all" and status not in VALID_STATUSES:
            allowed = ", ".join(sorted(VALID_STATUSES))
            raise FlatApiError(f"Невідомий статус {status!r}. Допустимі: {allowed}, all.")

    tasks = _load_data()["tasks"]
    result = []
    for index, task in enumerate(tasks):
        _validate_task(task, index)
        if status and status != "all" and task["status"] != status:
            continue
        result.append({
            "id": index,
            "title": task["title"],
            "room": task["room"],
            "who": task["who"],
            "assignee": NAMES[task["who"]],
            "points": task["points"],
            "status": task["status"],
        })
    return result


def calculate_points(member_id: int) -> dict[str, Any]:
    if isinstance(member_id, bool) or not isinstance(member_id, int):
        raise FlatApiError("Аргумент member_id має бути цілим числом.")
    if not 0 <= member_id < len(NAMES):
        raise FlatApiError(f"Невідомий member_id: {member_id}. Допустимий діапазон: 0–{len(NAMES)-1}.")

    tasks = _load_data()["tasks"]
    earned = 0
    confirmed_count = 0
    for index, task in enumerate(tasks):
        _validate_task(task, index)
        if task["who"] == member_id and task["status"] == "виконано":
            earned += task["points"]
            confirmed_count += 1

    base = START_POINTS[member_id]
    return {
        "member_id": member_id,
        "name": NAMES[member_id],
        "base_points": base,
        "confirmed_tasks_count": confirmed_count,
        "confirmed_tasks_points": earned,
        "total_points": base + earned,
    }


TOOLS = [
    {
        "name": "list_chores",
        "description": "Повертає реальні завдання FlatWars, опційно фільтруючи за статусом.",
        "inputSchema": {
            "type": "object",
            "properties": {"status": {"type": "string", "description": "нове, на перевірці, відхилено, виконано або all"}},
            "additionalProperties": False,
        },
    },
    {
        "name": "calculate_points",
        "description": "Рахує рейтинг учасника: стартові бали плюс бали лише за завдання зі статусом виконано.",
        "inputSchema": {
            "type": "object",
            "properties": {"member_id": {"type": "integer", "minimum": 0, "maximum": 3}},
            "required": ["member_id"],
            "additionalProperties": False,
        },
    },
]


def handle_mcp_request(req: dict[str, Any]) -> dict[str, Any] | None:
    if not isinstance(req, dict):
        return {"jsonrpc": "2.0", "id": None, "error": {"code": -32600, "message": "Запит має бути JSON-об'єктом."}}
    req_id = req.get("id")
    method = req.get("method")

    if method == "notifications/initialized":
        return None
    if method == "initialize":
        return {
            "jsonrpc": "2.0", "id": req_id,
            "result": {
                "protocolVersion": "2024-11-05",
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "flat_api", "version": "1.0.0"},
            },
        }
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": TOOLS}}
    if method == "tools/call":
        params = req.get("params")
        if not isinstance(params, dict):
            return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32602, "message": "params має бути об'єктом."}}
        name = params.get("name")
        args = params.get("arguments", {})
        if not isinstance(args, dict):
            return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32602, "message": "arguments має бути об'єктом."}}
        try:
            if name == "list_chores":
                unknown = set(args) - {"status"}
                if unknown:
                    raise FlatApiError(f"Невідомі аргументи list_chores: {', '.join(sorted(unknown))}.")
                output = list_chores(args.get("status"))
            elif name == "calculate_points":
                unknown = set(args) - {"member_id"}
                if unknown:
                    raise FlatApiError(f"Невідомі аргументи calculate_points: {', '.join(sorted(unknown))}.")
                if "member_id" not in args:
                    raise FlatApiError("Не передано обов'язковий аргумент member_id.")
                output = calculate_points(args["member_id"])
            else:
                return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32602, "message": f"Невідомий tool: {name!r}."}}
            return {
                "jsonrpc": "2.0", "id": req_id,
                "result": {"content": [{"type": "text", "text": json.dumps(output, ensure_ascii=False)}]},
            }
        except (FlatApiError, OSError) as exc:
            return {
                "jsonrpc": "2.0", "id": req_id,
                "result": {"content": [{"type": "text", "text": f"Помилка: {exc}"}], "isError": True},
            }

    if req_id is not None:
        return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": f"Метод не підтримується: {method}"}}
    return None


def run_mcp_stdio() -> None:
    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            request = json.loads(line)
            response = handle_mcp_request(request)
        except json.JSONDecodeError as exc:
            response = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": f"Невалідний JSON: {exc}"}}
        if response is not None:
            sys.stdout.write(json.dumps(response, ensure_ascii=False) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    run_mcp_stdio()
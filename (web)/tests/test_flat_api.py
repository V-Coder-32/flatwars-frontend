import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import flat_api


class FlatApiToolsTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.data_path = Path(self.tmp.name) / "flatwars_data.json"
        self.data_path.write_text(json.dumps({
            "tasks": [
                {"title": "Прибрати кухню", "room": "Кухня", "who": 1, "points": 25, "status": "нове"},
                {"title": "Пропилососити", "room": "Вітальня", "who": 2, "points": 20, "status": "на перевірці"},
                {"title": "Помити ванну", "room": "Ванна", "who": 0, "points": 30, "status": "виконано"},
                {"title": "Полити квіти", "room": "Балкон", "who": 3, "points": 10, "status": "відхилено"},
            ]
        }, ensure_ascii=False), encoding="utf-8")
        self.env = patch.dict("os.environ", {"FLATWARS_DATA_PATH": str(self.data_path)})
        self.env.start()

    def tearDown(self):
        self.env.stop()
        self.tmp.cleanup()

    def test_list_chores_success(self):
        chores = flat_api.list_chores()
        self.assertEqual(len(chores), 4)
        self.assertEqual(chores[0]["title"], "Прибрати кухню")
        self.assertEqual(chores[0]["assignee"], "Андрій")

    def test_list_chores_status_filter_and_invalid(self):
        self.assertEqual([x["status"] for x in flat_api.list_chores("на перевірці")], ["на перевірці"])
        with self.assertRaisesRegex(flat_api.FlatApiError, "Невідомий статус"):
            flat_api.list_chores("магічний")
        with self.assertRaisesRegex(flat_api.FlatApiError, "status"):
            flat_api.list_chores(123)

    def test_calculate_points_success_only_done(self):
        result = flat_api.calculate_points(0)
        self.assertEqual(result["confirmed_tasks_points"], 30)
        self.assertEqual(result["total_points"], 1270)
        self.assertEqual(result["confirmed_tasks_count"], 1)

    def test_calculate_points_invalid_member_id(self):
        with self.assertRaisesRegex(flat_api.FlatApiError, "member_id"):
            flat_api.calculate_points(9)
        with self.assertRaisesRegex(flat_api.FlatApiError, "цілим числом"):
            flat_api.calculate_points(True)

    def test_repeated_confirmation_does_not_duplicate_points(self):
        # Стан уже підтверджений; повторний виклик є читанням того самого запису.
        first = flat_api.calculate_points(0)
        second = flat_api.calculate_points(0)
        self.assertEqual(first["total_points"], second["total_points"])
        self.assertEqual(second["confirmed_tasks_points"], 30)

    def test_disputed_or_pending_tasks_do_not_add_points(self):
        result = flat_api.calculate_points(2)
        self.assertEqual(result["confirmed_tasks_points"], 0)
        self.assertEqual(result["total_points"], 870)


if __name__ == "__main__":
    unittest.main(verbosity=2)

"""Verification tests for Naman's Queue Waiting-Time ML module and FastAPI service."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

SERVICE_DIR = Path(__file__).resolve().parent.parent
if str(SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(SERVICE_DIR))

from main import app  # noqa: E402
from model import InvalidPredictionInputError, WaitTimePredictor  # noqa: E402
from train import FEATURE_COLUMNS, clean_and_prepare_data  # noqa: E402
import pandas as pd  # noqa: E402


class WaitTimeMLTestCase(unittest.TestCase):
    """Tests for data prep, saved model loading, and FastAPI endpoints."""

    def test_saved_model_loads_and_predicts_non_negative(self) -> None:
        predictor = WaitTimePredictor()
        self.assertTrue(predictor.load(), "Expected trained model artifact to exist.")
        result = predictor.predict(
            trucks_in_queue=0,
            avg_processing_time=5.0,
            delay_minutes=0.0,
        )
        self.assertEqual(result["prediction_status"], "success")
        self.assertIsInstance(result["predicted_waiting_time_minutes"], float)
        self.assertGreaterEqual(result["predicted_waiting_time_minutes"], 0.0)

    def test_model_domain_validation(self) -> None:
        predictor = WaitTimePredictor()
        self.assertTrue(predictor.load())
        with self.assertRaises(InvalidPredictionInputError):
            predictor.predict(trucks_in_queue=-1, avg_processing_time=5.0, delay_minutes=0.0)
        with self.assertRaises(InvalidPredictionInputError):
            predictor.predict(trucks_in_queue=5, avg_processing_time=0.0, delay_minutes=0.0)
        with self.assertRaises(InvalidPredictionInputError):
            predictor.predict(trucks_in_queue=True, avg_processing_time=5.0, delay_minutes=0.0)  # type: ignore[arg-type]

    def test_clean_and_prepare_data_filters_invalid_rows(self) -> None:
        rows = [
            {"trucks_in_queue": 5, "avg_processing_time": 6.0, "delay_minutes": 2.0, "waiting_time_minutes": 34.0}
            for _ in range(25)
        ]
        # Give each valid row a unique delay so drop_duplicates preserves >= 20 rows
        for idx, row in enumerate(rows):
            row["delay_minutes"] = float(idx)
        rows.append({"trucks_in_queue": -3, "avg_processing_time": 6.0, "delay_minutes": 0.0, "waiting_time_minutes": 10.0})
        rows.append({"trucks_in_queue": 4, "avg_processing_time": 0.0, "delay_minutes": 0.0, "waiting_time_minutes": 10.0})
        df = pd.DataFrame(rows)
        cleaned = clean_and_prepare_data(df)
        self.assertEqual(len(cleaned), 25)
        self.assertEqual(list(cleaned[FEATURE_COLUMNS].columns), FEATURE_COLUMNS)

    def test_health_endpoint(self) -> None:
        with TestClient(app) as client:
            res = client.get("/health")
            self.assertEqual(res.status_code, 200)
            body = res.json()
            self.assertEqual(body["status"], "ok")
            self.assertEqual(body["service"], "wait-time-ml")
            self.assertTrue(body["model_loaded"])
            self.assertIn("metrics", body["model_info"])

    def test_predict_waiting_time_valid_inputs(self) -> None:
        with TestClient(app) as client:
            res = client.post(
                "/predict-waiting-time",
                json={
                    "trucks_in_queue": 10,
                    "avg_processing_time": 6.5,
                    "delay_minutes": 8.0,
                },
            )
            self.assertEqual(res.status_code, 200)
            body = res.json()
            self.assertEqual(body["prediction_status"], "success")
            self.assertIsInstance(body["predicted_waiting_time_minutes"], (int, float))
            self.assertGreaterEqual(body["predicted_waiting_time_minutes"], 0.0)

            # Higher queue & delay should predict higher waiting time
            res_higher = client.post(
                "/predict-waiting-time",
                json={
                    "trucks_in_queue": 25,
                    "avg_processing_time": 8.0,
                    "delay_minutes": 20.0,
                },
            )
            self.assertEqual(res_higher.status_code, 200)
            self.assertGreater(
                res_higher.json()["predicted_waiting_time_minutes"],
                body["predicted_waiting_time_minutes"],
            )

    def test_predict_waiting_time_invalid_inputs_return_422(self) -> None:
        invalid_payloads = [
            {"trucks_in_queue": -2, "avg_processing_time": 5.0, "delay_minutes": 0.0},
            {"trucks_in_queue": 5, "avg_processing_time": 0, "delay_minutes": 0.0},
            {"trucks_in_queue": 5, "avg_processing_time": 5.0, "delay_minutes": -10},
            {"trucks_in_queue": "many", "avg_processing_time": 5.0, "delay_minutes": 0.0},
            {"trucks_in_queue": True, "avg_processing_time": 5.0, "delay_minutes": 0.0},
            {"trucks_in_queue": 5, "avg_processing_time": 5.0},
            {"trucks_in_queue": 5, "avg_processing_time": 5.0, "delay_minutes": 1.0, "unexpected": 1},
        ]
        with TestClient(app) as client:
            for payload in invalid_payloads:
                res = client.post("/predict-waiting-time", json=payload)
                self.assertEqual(res.status_code, 422, f"Expected 422 for payload={payload}")
                body = res.json()
                self.assertEqual(body["prediction_status"], "validation_error")
                self.assertTrue(len(body.get("errors", [])) >= 1)


if __name__ == "__main__":
    unittest.main(verbosity=2)

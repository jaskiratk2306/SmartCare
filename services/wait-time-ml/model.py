"""Model loading, input validation, and inference logic for waiting-time prediction."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_MODEL_PATH = BASE_DIR / "models" / "wait_time_model.joblib"
DEFAULT_METADATA_PATH = BASE_DIR / "models" / "model_metadata.json"

FEATURE_COLUMNS = ["trucks_in_queue", "avg_processing_time", "delay_minutes"]


class ModelNotLoadedError(RuntimeError):
    """Raised when inference is requested before a trained model is loaded."""


class InvalidPredictionInputError(ValueError):
    """Raised when prediction inputs fail domain validation."""


def validate_features(
    trucks_in_queue: int,
    avg_processing_time: float,
    delay_minutes: float,
) -> tuple[int, float, float]:
    """Validate feature types and physical domain bounds."""
    if isinstance(trucks_in_queue, bool) or not isinstance(trucks_in_queue, int):
        raise InvalidPredictionInputError("trucks_in_queue must be an integer.")
    if isinstance(avg_processing_time, bool) or not isinstance(
        avg_processing_time, (int, float)
    ):
        raise InvalidPredictionInputError("avg_processing_time must be numeric.")
    if isinstance(delay_minutes, bool) or not isinstance(delay_minutes, (int, float)):
        raise InvalidPredictionInputError("delay_minutes must be numeric.")

    avg_proc = float(avg_processing_time)
    delay = float(delay_minutes)

    if not math.isfinite(avg_proc) or not math.isfinite(delay):
        raise InvalidPredictionInputError("Input values must be finite numbers.")
    if trucks_in_queue < 0 or trucks_in_queue > 500:
        raise InvalidPredictionInputError(
            "trucks_in_queue must be between 0 and 500."
        )
    if avg_proc <= 0 or avg_proc > 120:
        raise InvalidPredictionInputError(
            "avg_processing_time must be greater than 0 and at most 120 minutes."
        )
    if delay < 0 or delay > 600:
        raise InvalidPredictionInputError(
            "delay_minutes must be between 0 and 600 minutes."
        )

    return trucks_in_queue, avg_proc, delay


class WaitTimePredictor:
    """Loads a pre-trained Scikit-learn pipeline and serves predictions."""

    def __init__(
        self,
        model_path: Path = DEFAULT_MODEL_PATH,
        metadata_path: Path = DEFAULT_METADATA_PATH,
    ) -> None:
        self.model_path = model_path
        self.metadata_path = metadata_path
        self._model: Any = None
        self._metadata: dict[str, Any] = {}

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    @property
    def metadata(self) -> dict[str, Any]:
        return dict(self._metadata)

    def load(self) -> bool:
        """Load serialized model and metadata from disk if available."""
        if not self.model_path.exists():
            self._model = None
            self._metadata = {}
            return False

        self._model = joblib.load(self.model_path)
        if self.metadata_path.exists():
            self._metadata = json.loads(
                self.metadata_path.read_text(encoding="utf-8")
            )
        else:
            self._metadata = {"model_name": type(self._model).__name__}
        return True

    def predict(
        self,
        trucks_in_queue: int,
        avg_processing_time: float,
        delay_minutes: float,
    ) -> dict[str, Any]:
        """Validate inputs and return a non-negative waiting-time prediction."""
        if not self.is_loaded:
            raise ModelNotLoadedError(
                f"Trained model not found at {self.model_path}. Run 'python train.py' first."
            )

        q_len, proc_time, delay = validate_features(
            trucks_in_queue=trucks_in_queue,
            avg_processing_time=avg_processing_time,
            delay_minutes=delay_minutes,
        )

        features_df = pd.DataFrame(
            [
                {
                    "trucks_in_queue": q_len,
                    "avg_processing_time": proc_time,
                    "delay_minutes": delay,
                }
            ],
            columns=FEATURE_COLUMNS,
        )

        raw_prediction = float(self._model.predict(features_df)[0])
        predicted_minutes = round(max(0.0, raw_prediction), 2)

        return {
            "predicted_waiting_time_minutes": predicted_minutes,
            "prediction_status": "success",
            "model_name": self._metadata.get("model_name", "baseline-regression"),
            "model_version": self._metadata.get("model_version", "baseline-v1"),
        }

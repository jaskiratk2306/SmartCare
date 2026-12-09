"""Training pipeline for the queue waiting-time baseline regression model.

Loads the synthetic procurement queue dataset (generating it first if absent),
cleans and validates the data, splits into train/test sets, trains baseline
Scikit-learn regression models, evaluates MAE and RMSE, and persists the best
baseline model artifact for FastAPI inference.
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

from dataset.generate_dataset import DEFAULT_OUTPUT_PATH, save_synthetic_dataset

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"
DEFAULT_MODEL_PATH = MODELS_DIR / "wait_time_model.joblib"
DEFAULT_METADATA_PATH = MODELS_DIR / "model_metadata.json"

FEATURE_COLUMNS = ["trucks_in_queue", "avg_processing_time", "delay_minutes"]
TARGET_COLUMN = "waiting_time_minutes"


def clean_and_prepare_data(df: pd.DataFrame) -> pd.DataFrame:
    """Validate schema, coerce numeric columns, and remove invalid rows."""
    required_columns = FEATURE_COLUMNS + [TARGET_COLUMN]
    missing_cols = [col for col in required_columns if col not in df.columns]
    if missing_cols:
        raise ValueError(f"Dataset is missing required columns: {missing_cols}")

    cleaned = df[required_columns].copy()
    for col in required_columns:
        cleaned[col] = pd.to_numeric(cleaned[col], errors="coerce")

    cleaned = cleaned.dropna(subset=required_columns)
    cleaned = cleaned[
        (cleaned["trucks_in_queue"] >= 0)
        & (cleaned["avg_processing_time"] > 0)
        & (cleaned["delay_minutes"] >= 0)
        & (cleaned["waiting_time_minutes"] >= 0)
    ]
    cleaned = cleaned.drop_duplicates().reset_index(drop=True)
    cleaned["trucks_in_queue"] = cleaned["trucks_in_queue"].astype(int)

    if len(cleaned) < 20:
        raise ValueError(
            f"Insufficient valid rows ({len(cleaned)}) after data cleaning."
        )
    return cleaned


def evaluate_predictions(y_true: pd.Series, y_pred: np.ndarray) -> dict[str, float]:
    """Compute regression evaluation metrics (MAE, RMSE, R2)."""
    clipped_pred = np.clip(y_pred, 0.0, None)
    mae = float(mean_absolute_error(y_true, clipped_pred))
    rmse = float(root_mean_squared_error(y_true, clipped_pred))
    r2 = float(r2_score(y_true, clipped_pred))
    return {
        "mae": round(mae, 4),
        "rmse": round(rmse, 4),
        "r2": round(r2, 4),
    }


def train_and_save(
    dataset_path: Path = DEFAULT_OUTPUT_PATH,
    model_path: Path = DEFAULT_MODEL_PATH,
    metadata_path: Path = DEFAULT_METADATA_PATH,
    regenerate_dataset: bool = False,
    test_size: float = 0.2,
    random_state: int = 42,
) -> dict[str, Any]:
    """Run end-to-end data prep, baseline model training, evaluation, and saving."""
    if regenerate_dataset or not dataset_path.exists():
        save_synthetic_dataset(output_path=dataset_path, seed=random_state)

    raw_df = pd.read_csv(dataset_path)
    raw_row_count = len(raw_df)
    clean_df = clean_and_prepare_data(raw_df)

    X = clean_df[FEATURE_COLUMNS]
    y = clean_df[TARGET_COLUMN]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state
    )

    candidates: dict[str, Pipeline] = {
        "LinearRegression": Pipeline(
            [
                ("scaler", StandardScaler()),
                ("regressor", LinearRegression()),
            ]
        ),
        "PolynomialRidgeBaseline": Pipeline(
            [
                ("poly", PolynomialFeatures(degree=2, include_bias=False)),
                ("scaler", StandardScaler()),
                ("regressor", Ridge(alpha=1.0, random_state=random_state)),
            ]
        ),
    }

    evaluation_results: dict[str, dict[str, float]] = {}
    best_name = ""
    best_pipeline: Pipeline | None = None
    best_rmse = float("inf")

    for name, pipeline in candidates.items():
        pipeline.fit(X_train, y_train)
        preds = pipeline.predict(X_test)
        metrics = evaluate_predictions(y_test, preds)
        evaluation_results[name] = metrics
        if metrics["rmse"] < best_rmse:
            best_rmse = metrics["rmse"]
            best_name = name
            best_pipeline = pipeline

    assert best_pipeline is not None

    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(best_pipeline, model_path)

    metadata: dict[str, Any] = {
        "model_name": best_name,
        "model_version": "baseline-v1",
        "trained_at_utc": datetime.now(timezone.utc).isoformat(),
        "dataset_source": f"synthetic_sample ({dataset_path.name})",
        "is_production_ready": False,
        "disclaimer": (
            "Baseline regression model trained on synthetic sample data for prototype "
            "integration; not trained on real government procurement data."
        ),
        "features": FEATURE_COLUMNS,
        "target": TARGET_COLUMN,
        "rows_raw": raw_row_count,
        "rows_cleaned": len(clean_df),
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "metrics": evaluation_results[best_name],
        "candidate_comparison": evaluation_results,
    }

    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return metadata


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Train the baseline queue waiting-time regression model."
    )
    parser.add_argument(
        "--dataset",
        type=Path,
        default=DEFAULT_OUTPUT_PATH,
        help="Path to training CSV dataset.",
    )
    parser.add_argument(
        "--model-out",
        type=Path,
        default=DEFAULT_MODEL_PATH,
        help="Output path for the serialized joblib model.",
    )
    parser.add_argument(
        "--regenerate",
        action="store_true",
        help="Regenerate the synthetic dataset before training.",
    )
    args = parser.parse_args()

    metadata = train_and_save(
        dataset_path=args.dataset,
        model_path=args.model_out,
        metadata_path=args.model_out.parent / "model_metadata.json",
        regenerate_dataset=args.regenerate,
    )

    print("=== Queue Waiting-Time Baseline Model Training Complete ===")
    print(f"Dataset source : {metadata['dataset_source']}")
    print(f"Cleaned rows   : {metadata['rows_cleaned']} (train={metadata['train_samples']}, test={metadata['test_samples']})")
    print(f"Selected model : {metadata['model_name']}")
    print(f"Test MAE       : {metadata['metrics']['mae']} minutes")
    print(f"Test RMSE      : {metadata['metrics']['rmse']} minutes")
    print(f"Test R2        : {metadata['metrics']['r2']}")
    print(f"Saved model    : {args.model_out}")


if __name__ == "__main__":
    main()

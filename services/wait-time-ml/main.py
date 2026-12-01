"""FastAPI service exposing Naman's Queue Waiting-Time Prediction model (PS-26032)."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator

from model import (
    InvalidPredictionInputError,
    ModelNotLoadedError,
    WaitTimePredictor,
)

logger = logging.getLogger("wait-time-ml")
logging.basicConfig(level=logging.INFO)

predictor = WaitTimePredictor()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Load the serialized ML model once during application startup."""
    loaded = predictor.load()
    if loaded:
        logger.info(
            "Loaded waiting-time ML model: %s",
            predictor.metadata.get("model_name", "unknown"),
        )
    else:
        logger.warning(
            "Model artifact missing at %s. Run 'python train.py' to train and save the model.",
            predictor.model_path,
        )
    yield


app = FastAPI(
    title="PS-26032 Queue Waiting-Time ML Service",
    description=(
        "Baseline Scikit-learn waiting-time prediction microservice for "
        "Smart Procurement Scheduling & Queue Management Platform."
    ),
    version="0.1.0",
    lifespan=lifespan,
)

# Enable CORS for local Next.js frontend (3000), Express mock-server (4000), and backend (5000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:4000",
        "http://127.0.0.1:4000",
        "http://localhost:5000",
        "http://127.0.0.1:5000",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class WaitingTimeRequest(BaseModel):
    """Input payload for queue waiting-time prediction."""

    model_config = ConfigDict(extra="forbid")

    trucks_in_queue: int = Field(
        ...,
        ge=0,
        le=500,
        description="Number of trucks/tokens currently ahead in queue (0-500).",
        examples=[8],
    )
    avg_processing_time: float = Field(
        ...,
        gt=0,
        le=120,
        allow_inf_nan=False,
        description="Average processing time per truck in minutes (> 0 and <= 120).",
        examples=[6.5],
    )
    delay_minutes: float = Field(
        ...,
        ge=0,
        le=600,
        allow_inf_nan=False,
        description="Current operational delay in minutes (0-600).",
        examples=[10.0],
    )

    @field_validator("trucks_in_queue", "avg_processing_time", "delay_minutes", mode="before")
    @classmethod
    def reject_boolean_values(cls, value: Any) -> Any:
        """Reject booleans since Python bool is a subclass of int."""
        if isinstance(value, bool):
            raise ValueError("Boolean values are not valid numeric inputs.")
        return value


class WaitingTimeResponse(BaseModel):
    """Prediction response returned by POST /predict-waiting-time."""

    predicted_waiting_time_minutes: float = Field(
        ..., ge=0.0, description="Predicted waiting time in minutes (non-negative)."
    )
    prediction_status: str = Field(..., description="Status of the prediction request.")
    model_name: str = Field(..., description="Trained baseline model identifier.")
    model_version: str = Field(..., description="Model version tag.")


class HealthResponse(BaseModel):
    """Health check response for GET /health."""

    status: str
    service: str
    model_loaded: bool
    model_info: dict[str, Any] | None = None


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Return structured, readable validation errors for invalid request payloads."""
    errors = []
    for err in exc.errors():
        loc = ".".join(str(part) for part in err.get("loc", []) if part != "body")
        errors.append({"field": loc or "body", "message": err.get("msg", "Invalid input")})
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "prediction_status": "validation_error",
            "detail": "Invalid input payload for waiting-time prediction.",
            "errors": errors,
        },
    )


@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check() -> HealthResponse:
    """Check service and model readiness."""
    if not predictor.is_loaded:
        return HealthResponse(
            status="degraded",
            service="wait-time-ml",
            model_loaded=False,
            model_info={
                "message": "Model file not loaded. Run 'python train.py' to train and save the model."
            },
        )

    meta = predictor.metadata
    return HealthResponse(
        status="ok",
        service="wait-time-ml",
        model_loaded=True,
        model_info={
            "model_name": meta.get("model_name"),
            "model_version": meta.get("model_version"),
            "features": meta.get("features"),
            "metrics": meta.get("metrics"),
            "is_production_ready": meta.get("is_production_ready", False),
        },
    )


@app.post(
    "/predict-waiting-time",
    response_model=WaitingTimeResponse,
    tags=["Prediction"],
)
def predict_waiting_time(payload: WaitingTimeRequest) -> WaitingTimeResponse:
    """Predict estimated farmer/truck waiting time at a procurement centre."""
    try:
        if not predictor.is_loaded:
            # Attempt lazy reload in case model was trained after service startup
            predictor.load()

        result = predictor.predict(
            trucks_in_queue=payload.trucks_in_queue,
            avg_processing_time=payload.avg_processing_time,
            delay_minutes=payload.delay_minutes,
        )
        return WaitingTimeResponse(**result)
    except ModelNotLoadedError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except InvalidPredictionInputError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception("Unexpected error during waiting-time prediction")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal error while computing waiting-time prediction.",
        ) from exc


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)

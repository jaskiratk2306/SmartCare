# Queue Waiting-Time Prediction Service (`wait-time-ml`)

**Project:** Smart Procurement Scheduling & Queue Management Platform (`PS-26032`)  
**Contributor:** Naman Katare (CSE Data Science)  
**Scope:** Independent Python/FastAPI ML microservice for estimating farmer/truck queue waiting time at a procurement centre.

> **Prototype Notice:** The baseline regression model in this service is trained exclusively on a small **synthetic sample dataset** (`dataset/procurement_queue_synthetic.csv`). It is **not** production-ready and is **not** trained on real government procurement data.

---

## Directory Structure

```text
services/wait-time-ml/
├── dataset/
│   ├── __init__.py
│   ├── generate_dataset.py               # Deterministic synthetic queue dataset generator
│   └── procurement_queue_synthetic.csv   # 600 synthetic training/test rows
├── models/
│   ├── .gitkeep
│   ├── wait_time_model.joblib            # Serialized Scikit-learn Pipeline
│   └── model_metadata.json               # Features, dataset info, and MAE/RMSE/R2 metrics
├── tests/
│   └── test_api.py                       # Unit & FastAPI endpoint validation tests
├── main.py                               # FastAPI application (port 8000)
├── model.py                              # Model loader, input validation, prediction helper
├── train.py                              # Data cleaning, train/test split, training & evaluation
├── requirements.txt                      # Python dependencies
└── README.md                             # Setup, API contract, and integration notes
```

---

## ML Pipeline Summary

- **Input Features:**
  - `trucks_in_queue` (integer, `0` to `500`) — number of trucks/tokens ahead in queue
  - `avg_processing_time` (float, `> 0` to `120` minutes) — average processing time per truck
  - `delay_minutes` (float, `0` to `600` minutes) — active operational delay (e.g., weighbridge/assay slowdown)
- **Target Variable:**
  - `waiting_time_minutes` (float, `>= 0` minutes)
- **Model Candidates Evaluated (`train.py`):**
  - `LinearRegression` (`StandardScaler` + `LinearRegression`)
  - `PolynomialRidgeBaseline` (`PolynomialFeatures(degree=2)` + `StandardScaler` + `Ridge(alpha=1.0)`) — automatically selected when lowest test RMSE is achieved, capturing the multiplicative interaction between `trucks_in_queue` and `avg_processing_time`.
- **Evaluation Metrics:** `MAE`, `RMSE`, and `R2` computed on an 80/20 train/test split (`random_state=42`) and saved in `models/model_metadata.json`.

---

## Windows CMD Setup & Run Commands

Open **Command Prompt (`cmd.exe`)** in `services\wait-time-ml`:

```cmd
cd services\wait-time-ml

REM 1. (Recommended) Create and activate a virtual environment
python -m venv .venv
.venv\Scripts\activate

REM 2. Install Python dependencies
pip install -r requirements.txt

REM 3. Train the baseline model (generates/uses synthetic dataset and saves model)
python train.py --regenerate

REM 4. Run automated verification tests
python tests\test_api.py

REM 5. Start the FastAPI prediction server on port 8000
uvicorn main:app --host 0.0.0.0 --port 8000
```

Interactive OpenAPI docs will be available at `http://localhost:8000/docs`.

---

## API Contract

Base URL (local): `http://localhost:8000`

### `GET /health`

Returns service health, model load status, and saved training metrics.

**Response (`200 OK`):**
```json
{
  "status": "ok",
  "service": "wait-time-ml",
  "model_loaded": true,
  "model_info": {
    "model_name": "PolynomialRidgeBaseline",
    "model_version": "baseline-v1",
    "features": ["trucks_in_queue", "avg_processing_time", "delay_minutes"],
    "metrics": {
      "mae": 2.7823,
      "rmse": 3.4812,
      "r2": 0.9995
    },
    "is_production_ready": false
  }
}
```

### `POST /predict-waiting-time`

Predicts estimated queue waiting time in minutes using the pre-trained model.

**Request Body:**
```json
{
  "trucks_in_queue": 10,
  "avg_processing_time": 6.5,
  "delay_minutes": 8.0
}
```

**Response (`200 OK`):**
```json
{
  "predicted_waiting_time_minutes": 77.48,
  "prediction_status": "success",
  "model_name": "PolynomialRidgeBaseline",
  "model_version": "baseline-v1"
}
```

**Validation Error Response (`422 Unprocessable Entity`):**
```json
{
  "prediction_status": "validation_error",
  "detail": "Invalid input payload for waiting-time prediction.",
  "errors": [
    {
      "field": "trucks_in_queue",
      "message": "Input should be greater than or equal to 0"
    }
  ]
}
```

---

## Integration Guide for the Monorepo

This service runs **alongside** (and does not replace) the existing Node.js services:
- `apps/web` (Next.js 14): port `3000`
- `services/mock-server` (Express + Socket.io): port `4000`
- `backend` (Express + MongoDB): port `5000`
- `services/wait-time-ml` (Python FastAPI ML service): port `8000`

To connect `services/mock-server/src/routes/predict.ts` (`POST /predict/eta`) later without breaking `ETAPredictRequest` / `ETAPredictResponse` in `packages/contracts/src/index.ts`:
1. Keep `ETAPredictRequest` (`{ centreId, tokensAhead }`) and `ETAPredictResponse` (`{ etaMinutes }`) unchanged.
2. In `services/mock-server/src/routes/predict.ts`, map `tokensAhead` -> `trucks_in_queue`, derive `avg_processing_time` from the centre's hourly capacity (`60 / centre.capacity`, e.g., `3`–`5` min), and estimate `delay_minutes` from active congestion/delays.
3. Call `http://127.0.0.1:8000/predict-waiting-time` with a short timeout and fall back to the existing mock formula (`Math.max(3, tokensAhead * 5 + 3)`) if the ML service is offline.

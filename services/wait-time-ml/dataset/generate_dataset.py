"""Synthetic dataset generator for procurement centre queue waiting-time prediction.

Generates a sample/synthetic dataset exclusively for training and evaluating
Naman Katare's baseline ML waiting-time prediction model (PS-26032).
This is NOT real government procurement data.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
import pandas as pd

DEFAULT_OUTPUT_PATH = Path(__file__).resolve().parent / "procurement_queue_synthetic.csv"


def generate_synthetic_dataset(
    num_samples: int = 600,
    seed: int = 42,
) -> pd.DataFrame:
    """Generate synthetic queue records with realistic mandi processing dynamics.

    Features:
      - trucks_in_queue: integer count of trucks/tokens ahead (0 to 40)
      - avg_processing_time: average processing time per truck in minutes (3.0 to 15.0)
      - delay_minutes: current operational delay in minutes (0.0 to 45.0)

    Target:
      - waiting_time_minutes: estimated waiting time in minutes (>= 0.0)
    """
    rng = np.random.default_rng(seed)

    trucks_in_queue = rng.integers(0, 41, size=num_samples)
    avg_processing_time = np.round(rng.uniform(3.0, 15.0, size=num_samples), 2)

    # Operational delays are zero/small on normal days, larger during disruptions
    has_delay = rng.random(size=num_samples) < 0.65
    raw_delays = rng.exponential(scale=10.0, size=num_samples)
    delay_minutes = np.where(has_delay, np.clip(raw_delays, 0.0, 45.0), 0.0)
    delay_minutes = np.round(delay_minutes, 2)

    # Base queueing time + mild congestion overhead when queues are long + noise
    base_queue_wait = trucks_in_queue * avg_processing_time
    congestion_overhead = 0.035 * (trucks_in_queue ** 2)
    noise = rng.normal(loc=0.0, scale=3.5, size=num_samples)

    # Even with 0 trucks ahead, token check-in takes a small non-negative time
    gate_overhead = np.where(trucks_in_queue == 0, rng.uniform(1.0, 4.0, size=num_samples), 2.0)

    waiting_time_minutes = base_queue_wait + congestion_overhead + delay_minutes + gate_overhead + noise
    waiting_time_minutes = np.round(np.clip(waiting_time_minutes, 0.0, None), 2)

    return pd.DataFrame(
        {
            "trucks_in_queue": trucks_in_queue,
            "avg_processing_time": avg_processing_time,
            "delay_minutes": delay_minutes,
            "waiting_time_minutes": waiting_time_minutes,
        }
    )


def save_synthetic_dataset(
    output_path: Path = DEFAULT_OUTPUT_PATH,
    num_samples: int = 600,
    seed: int = 42,
) -> Path:
    """Generate and save the synthetic dataset to CSV."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    df = generate_synthetic_dataset(num_samples=num_samples, seed=seed)
    df.to_csv(output_path, index=False)
    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate synthetic queue waiting-time dataset for baseline ML training."
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=DEFAULT_OUTPUT_PATH,
        help="Path to output CSV file.",
    )
    parser.add_argument(
        "--samples",
        type=int,
        default=600,
        help="Number of synthetic rows to generate.",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Random seed for reproducibility.",
    )
    args = parser.parse_args()
    saved_path = save_synthetic_dataset(
        output_path=args.output,
        num_samples=args.samples,
        seed=args.seed,
    )
    print(f"Generated {args.samples} synthetic records at: {saved_path}")


if __name__ == "__main__":
    main()

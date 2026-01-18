import os
from typing import Literal, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
from pyexpat.errors import messages

from data_io import list_locations, load_data, save_new_data, DEPTHS, VW_COLS, T_COLS
from modeler import model_key, target_column, train as train_model, save_model, load_model, forecast
from evaluation import evaluate_model

app = FastAPI(title="AI in Agriculture", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request and Response Models
class TrainRequest(BaseModel):
    """Data needed to train a model."""
    location: str
    granularity: Literal["daily", "hourly"]
    variable: Literal["VW", "T"]
    depth_cm: int


class PredictRequest(TrainRequest):
    """Data needed to make a prediction."""
    steps: int


class IngestRequest(BaseModel):
    """Data needed to ingest new data."""
    granularity: Literal["daily", "hourly"]
    location: str
    tsv_text: str


# API Endpoints
@app.get("/meta")
async def meta():
    return {
        "locations": list_locations(),
        "depths_cm": DEPTHS,
        "variables": ["VW", "T"],
        "granularities": ["daily", "hourly"],
    }

@app.post("/batch_evaluate")
async def batch_evaluate_api():
    """
    Evaluate all models and return their metrics.
    """
    results = []
    locations = list_locations()
    granularities = ["daily", "hourly"]
    variables = ["VW", "T"]
    depths = DEPTHS

    for loc in locations:
        for gran in granularities:
            try:
                df = load_data(loc, gran)
                for var in variables:
                    for depth in depths:
                        key = model_key(loc, gran, var, depth)
                        metrics = evaluate_model(df, gran, var, depth)
                        results.append({"model_key": key, **metrics})
            except FileNotFoundError:
                # This is expected if a location doesn't have both daily and hourly data
                pass
            except Exception as e:
                # Catch other exceptions to avoid stopping the entire batch
                results.append({"model_key": model_key(loc, gran, "unknown", 0), "error": str(e)})

    return {"evaluation_results": results}

@app.get("/data")
async def data(
    location: str,
    granularity: Literal["daily", "hourly"],
    variable: Optional[Literal["VW", "T"]] = "VW",
    depth_cm: int = 30,
    start: Optional[str] = None,
    end: Optional[str] = None,
):
    """
    Retrieve data for a specific location and granularity, optionally filtered by date range.
    """
    df = load_data(location, granularity)
    y_col = target_column(variable, depth_cm)

    df = df[["timestamp", y_col]].rename(columns={y_col: "value"})
    if start:
        df = df[df["timestamp"] >= pd.to_datetime(start)]
    if end:
        df = df[df["timestamp"] <= pd.to_datetime(end)]

    return {
        "location": location,
        "granularity": granularity,
        "variable": variable,
        "depth_cm": depth_cm,
        "rows": [
            {"timestamp": pd.to_datetime(r.timestamp).isoformat(), "value": None if pd.isna(r.value) else r.value}
            for r in df.itertuples(index=False)
        ],
    }

@app.post("/train")
async def train(req: TrainRequest):
    """
    Train a model for the specified location, granularity, variable, and depth.
    """
    df = load_data(req.location, req.granularity)
    y_col = target_column(req.variable, req.depth_cm)

    work = df[["timestamp", y_col]].dropna().rename(columns={y_col: "y"})
    if len(work) < 50:
        raise HTTPException(status_code=400, detail="Not enough data to train the model.")

    model, meta = train_model(df, req.granularity, req.variable, req.depth_cm)
    key = model_key(req.location, req.granularity, req.variable, req.depth_cm)
    save_model(key, model, meta)

    return {
        "model_key": key,
        "mae": meta.get("mae"),
        "n_observations": len(df),
    }

@app.post("/predict")
async def predict(req: PredictRequest):
    """
    Make predictions using a trained model for the specified location, granularity, variable, and depth.
    """
    df = load_data(req.location, req.granularity)
    y_col = target_column(req.variable, req.depth_cm)

    work = df[["timestamp", y_col]].dropna().rename(columns={y_col: "y"})
    if len(work) < 30:
        raise HTTPException(status_code=400, detail="Not enough data to make predictions (Need at least 30 observations).")

    key = model_key(req.location, req.granularity, req.variable, req.depth_cm)
    pack = load_model(key)
    if pack is None:
        model, meta = train(df, req.granularity, req.variable, req.depth_cm)
        save_model(key, model, meta)
        pack = {"model": model, "meta": meta}

    preds = forecast(pack, work, req.granularity, req.steps)
    return {
        "model_key": key,
        "rows": [
            {"timestamp": pd.to_datetime(r.timestamp).isoformat(), "yhat": float(r.yhat)}
            for r in preds.itertuples(index=False)
        ],
    }

@app.post("/ingest")
async def ingest(req: IngestRequest):
    """
    Ingest new data for a specific location and granularity.
    """
    try:
        save_new_data(req.granularity, req.location, req.tsv_text)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to ingest data: {e}")

    return {"status": "success", "message": f"Data ingested for {req.location} at {req.granularity} granularity."}

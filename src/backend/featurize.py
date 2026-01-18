import numpy as np
import pandas as pd


def add_time_features(df, granularity) -> pd.DataFrame:
    df = df.copy()
    ts = pd.to_datetime(df['timestamp'])
    df["year"] = ts.dt.year
    df["month"] = ts.dt.month
    df["day"] = ts.dt.day
    df["hour"] = ts.dt.hour
    df["doy"] = ts.dt.dayofyear
    df["dow"] = ts.dt.dayofweek
    df["sin_doy"] = np.sin(2 * np.pi * df["doy"] / 366.0)
    df["cos_doy"] = np.cos(2 * np.pi * df["doy"] / 366.0)
    if granularity == "hourly":
        df["sin_hour"] = np.sin(2 * np.pi * df["hour"] / 366.0)
        df["cos_hour"] = np.cos(2 * np.pi * df["hour"] / 366.0)
    elif granularity == "daily":
        df["sin_day"] = 0.0
        df["cos_day"] = 0.0
    return df

def add_lag_roll(df: pd.DataFrame, target_col, lags=(1, 24, 168), rolls=(24, 168)) -> pd.DataFrame:
    df = df.copy().sort_values("timestamp")
    for L in lags:
        df[f"lag_{L}"] = df[target_col].shift(L)
    for W in rolls:
        df[f"rollmean_{W}"] = df[target_col].rolling(W, min_periods=max(3, W//3)).mean()
        df[f"rollstd_{W}"] = df[target_col].rolling(W, min_periods=max(3, W//3)).std()

    return df

def build_feature_table(raw, target_col, granularity) -> pd.DataFrame:
    df = add_time_features(raw, granularity)
    if granularity == "daily":
        lags = (1, 7, 30)
        rolls = (7, 30)
    else:
        lags = (1, 24, 168)
        rolls = (24, 168)
    df = add_lag_roll(df, target_col, lags, rolls)
    return df.dropna().reset_index(drop=True)

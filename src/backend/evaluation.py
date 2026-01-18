from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error, mean_squared_error
from modeler import *
from data_io import DEPTHS


def evaluate_model(df: pd.DataFrame, granularity: str, variable: str, depth_cm: int):

    y_col = target_column(variable, depth_cm)
    if y_col not in df.columns:
        raise ValueError(f"Target column {y_col} not found in dataframe")

    work = df[["timestamp", y_col]].dropna().copy()
    if len(work) < 50:
        return {
            "error": "Not enough data to evaluate the model.",
            "n_observations": len(work),
        }

    table = build_feature_table(work.rename(columns={y_col: "y"}), target_col="y", granularity=granularity)
    feature_cols = [c for c in table.columns if c not in ["y", "timestamp"]]

    # Time-based split
    split_idx = int(len(table) * 0.8)
    train_df = table.iloc[:split_idx]
    test_df = table.iloc[split_idx:]

    if len(train_df) == 0 or len(test_df) == 0:
        return {
            "error": "Not enough data to create train/test split.",
            "n_observations": len(work),
        }

    X_train, X_test = train_df[feature_cols].values, train_df["y"].values
    y_train, y_test = test_df[feature_cols].values, test_df["y"].values

    # Train model
    n_estimators = 300 if len(train_df) > 100 else 100
    rf = RandomForestRegressor(n_estimators=n_estimators, random_state=42, n_jobs=-1)
    rf.fit(X_train, y_train)

    # Evaluate
    y_hat = rf.predict(X_test)
    matrics = {
        "mae": float(mean_absolute_error(y_test, y_hat)),
        "r2_score": float(r2_score(y_test, y_hat)),
        "mse": float(mean_squared_error(y_test, y_hat)),
        "rmse": float(root_mean_squared_error(y_test, y_hat)),
        "n_observations": len(work),
        "n_train":  len(train_df),
        "n_test": len(test_df),
    }

    return matrics

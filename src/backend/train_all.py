import os
import itertools
from data_io import list_locations, load_data, DEPTHS
from modeler import train, save_model, model_key


def train_all_models():
    """
    Train and save models for all combinations of locations, granularity, variable, and depth.
    :return:
    """
    locations = list_locations()
    granularities = ["daily", "hourly"]
    variables = ["VW", "T"]

    print(f"Found {len(locations)} locations and {len(granularities)} granularities."
          f" {len(variables)} variables. Starting training with all combinations.")

    count = 0
    for loc, gran, var, depth in itertools.product(locations, granularities, variables, DEPTHS):
        count += 1
        print(f"MODEL - {count} / {len(locations)*len(granularities)*len(variables)*len(DEPTHS)}")
        print(f"---\nTraining {loc}:{gran}:{var}:{depth}cm")
        try:
            df = load_data(loc, gran)
            if df.empty or len(df) < 50:
                print("  -> Skipping, not enough data to train.")
                continue

            model, meta = train(df, gran, var, depth)
            key = model_key(loc, gran, var, depth)
            save_model(key, model, meta)
            print(f"  -> Saved model for {key}; MAE: {meta.get('mae'):.4f}")

        except FileNotFoundError:
            print(f"  -> Skipping, data file not found.")

        except Exception as e:
            print(f"  -> Exception: {e}")


if __name__ == "__main__":
    train_all_models()

import pandas as pd
import geopandas as gpd
import rasterio
from rasterio.plot import show
import matplotlib.pyplot as plt
import plotly.express as px
import os


def plot_labeled_sensors(data_dir):
    """
    Visualises the spatial data with labeled sensor data.
    :param data_dir:
    :return:
    """
    sensors_shp_path = os.path.join(data_dir, 'CAF_sensors.shp')
    strips_shp_path = os.path.join(data_dir, 'CAF_strips.shp')
    dem_tif_path = os.path.join(data_dir, 'CAF_DEM.tif')

    sensors = gpd.read_file(sensors_shp_path)
    strips = gpd.read_file(strips_shp_path)
    dem = rasterio.open(dem_tif_path)

    print("Sensors data columns:")
    print(sensors.head())

    fig, ax = plt.subplots(1, 1, figsize=(10, 10))

    # Plot DEM
    show(dem, ax=ax, cmap='terrain')

    # Plot strips
    strips.plot(ax=ax, facecolor='none', edgecolor='black', linewidth=2)

    # Plot sensors
    sensors.plot(ax=ax, marker="o", color='red', markersize=10)

    for x, y, label in zip(sensors.geometry.x, sensors.geometry.y, sensors["Location"]):
        ax.text(x, y, label, fontsize=10, ha='left')

    ax.set_title("Sensors data")
    ax.set_xlabel("Longitude")
    ax.set_ylabel("Latitude")

    plt.show()
    # plt.savefig('labeled_sensors.png')

if __name__ == '__main__':
    plot_labeled_sensors("..")


from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import xarray as xr
from scipy.interpolate import griddata

BACKEND_DIR = Path(__file__).resolve().parents[1]
precip_ds = xr.open_dataset(BACKEND_DIR / "precip.mon.mean.nc")
dp = precip_ds
sst_ds = xr.open_dataset(BACKEND_DIR / "sst.mnmean.nc")
lons = sst_ds["lon"][:]
lats = sst_ds["lat"][:]
sst = sst_ds["sst"].sel(time=slice("1981-1-01", "2020-12-01"))
sst_clim = sst.groupby("time.month").mean(dim="time")
sst_anom = sst.groupby("time.month") - sst_clim


def clean_json(obj):
    """Recursively replace NaN and Infinity values with None in JSON serializable objects."""
    if isinstance(obj, dict):
        return {k: clean_json(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [clean_json(v) for v in obj]
    elif isinstance(obj, (int, float, np.number)):
        return None if np.isnan(obj) or np.isinf(obj) else obj
    return obj


def plot_mean_sst_anomaly_plotly(start_year_month, end_year_month, sst_anom, lons, lats):
    start_year, start_month = map(int, start_year_month.split('-'))
    end_year, end_month = map(int, end_year_month.split('-'))
    time_filtered = sst_anom.sel(time=slice(f'{start_year}-{start_month:02d}', f'{end_year}-{end_month:02d}'))
    mean_anom = time_filtered.mean(dim='time')
    data = mean_anom.values

    # Create figure
    fig = go.Figure()

    # Add SST anomaly heatmap (ensuring no contour lines appear)
    fig.add_trace(go.Contour(
        z=data,
        x=lons,
        y=lats,
        contours=dict(
            start=-2,
            end=2,
            size=0.2,
            coloring='heatmap',
            showlines=False  # Remove contour lines
        ),
        colorscale='RdBu_r',
        zmin=-2,
        zmax=2,
        colorbar=dict(
            title='(°C)',
            thickness=15,
            len=1.1,
            y=0.5,
            yanchor='middle',
            ticks='outside'
        ),
        hovertemplate='Lon: %{x:.1f}°<br>Lat: %{y:.1f}°<br>SST Anomaly: %{z:.2f}°C<extra></extra>',
        connectgaps=True,  # Ensure smooth shading
        line=dict(width=0)  # Explicitly remove black lines
    ))

    # Add land mask with a solid fill
    land_mask = np.isnan(data)
    fig.add_trace(go.Contour(
        z=land_mask.astype(float),
        x=lons,
        y=lats,
        contours=dict(
            start=0.5,
            end=0.5,
            size=0,
            coloring='fill'  # Fill land without contour lines
        ),
        colorscale=[[0, 'rgba(0,0,0,0)'], [1, 'rgb(180,180,180)']],  # Transparent to grey
        showscale=False,
        hoverongaps=False,
        hoverinfo='skip'
    ))

    # Update layout
    fig.update_layout(
        title=dict(
            text=f'Mean SST Anomaly ({start_year}-{start_month:02d} to {end_year}-{end_month:02d})',
            x=0.5,
            y=0.95
        ),
        plot_bgcolor='white',
        paper_bgcolor='white',
        xaxis=dict(
            title='Longitude',
            ticktext=['60°E', '120°E', '180°', '120°W', '60°W'],
            tickvals=[60, 120, 180, 240, 300],
            range=[0, 360],
            showgrid=False,
            zeroline=False,
        ),
        yaxis=dict(
            title='Latitude',
            ticktext=['30°S', '15°S', '0°', '15°N', '30°N'],
            tickvals=[-30, -15, 0, 15, 30],
            range=[-40, 40],
            showgrid=False,
            zeroline=False,
        ),
        showlegend=False,
    )
    return fig.to_json()


def plot_precip_anomaly_plotly(year, month, shapefile_path=BACKEND_DIR / "Shape File" / "Homogeneous Region Shape File1.shp"):
    try:
        shapefile = gpd.read_file(shapefile_path)
        lat_range = [6.5, 38.5]
        lon_range = [66.5, 100.0]

        climatology = dp['precip'].groupby('time.month').mean('time')
        selected_time = dp['precip'].sel(time=f'{year}-{month:02d}')
        anomaly = selected_time - climatology.sel(month=month)
        anomaly = anomaly.sel(lat=slice(lat_range[0], lat_range[1]), lon=slice(lon_range[0], lon_range[1]))
        anomaly = anomaly.squeeze()

        new_lon = np.linspace(lon_range[0], lon_range[1], 200)
        new_lat = np.linspace(lat_range[0], lat_range[1], 200)
        lon_grid, lat_grid = np.meshgrid(new_lon, new_lat)

        lon_vals, lat_vals = np.meshgrid(anomaly.lon.values, anomaly.lat.values)
        points = np.column_stack((lon_vals.ravel(), lat_vals.ravel()))
        values = anomaly.values.ravel()

        anomaly_interp = griddata(points, values, (lon_grid, lat_grid), method='linear')
        anomaly_interp = np.nan_to_num(anomaly_interp, nan=0.0)

        fig = go.Figure()
        fig.add_trace(go.Heatmap(
            z=anomaly_interp.tolist(),
            x=new_lon.tolist(),
            y=new_lat.tolist(),
            colorscale='RdBu_r',
            zmin=-5,
            zmax=5,
            colorbar=dict(title='Precipitation Anomaly')
        ))

        for _, shape in shapefile.iterrows():
            geometry = shape.geometry
            if geometry.geom_type == "Polygon":
                x, y = geometry.exterior.xy
                fig.add_trace(go.Scatter(x=list(x), y=list(y), mode='lines', line=dict(color='black'), showlegend=False))
            elif geometry.geom_type == "MultiPolygon":
                for polygon in geometry.geoms:
                    x, y = polygon.exterior.xy
                    fig.add_trace(go.Scatter(x=list(x), y=list(y), mode='lines', line=dict(color='black'), showlegend=False))

        fig.update_layout(title=f'Precipitation Anomaly for {year}-{month:02d} in Indian Subcontinent',
                          xaxis_title='Longitude',
                          yaxis_title='Latitude',
                          width=700, height=700,
                          autosize=True)

        return clean_json(fig.to_dict())
    except Exception as e:
        print(f"Error: {str(e)}")
        return None


def plot_moving_avg_sst(start_year, end_year, window_size=30):
    """
    Plots the mean SST (Sea Surface Temperature) for the Niño 3.4 region with a moving average using Plotly.

    Parameters:
        start_year (int): Start year.
        end_year (int): End year.
        window_size (int): Size of moving average window (default: 30 days).
    """
    df = sst_ds.to_dataframe().reset_index()
    
    # Ensure time is in datetime format
    df['time'] = pd.to_datetime(df['time'])

    # Convert start and end years to dates (first and last day of the year)
    start_date = pd.to_datetime(f'{start_year}-01-01')
    end_date = pd.to_datetime(f'{end_year}-12-31')

    # Filter data for the specified time range - corrected the filtering condition
    df_filtered = df[(df['time'] >= start_date) & (df['time'] <= end_date)].copy()

    # Define Niño 3.4 region bounds
    lat_min, lat_max = -5, 5
    lon_min, lon_max = -170, -120  # Western Hemisphere

    # Adjust longitudes if dataset uses 0-360 instead of -180 to 180
    if df_filtered['lon'].max() > 180:
        df_filtered.loc[:, 'lon'] = df_filtered['lon'].apply(lambda x: x - 360 if x > 180 else x)

    # Filter for Niño 3.4 region
    df_nino34 = df_filtered[(df_filtered['lat'] >= lat_min) & (df_filtered['lat'] <= lat_max) &
                           (df_filtered['lon'] >= lon_min) & (df_filtered['lon'] <= lon_max)]

    # Compute Mean SST over the Niño 3.4 region per time step
    mean_sst = df_nino34.groupby('time')['sst'].mean().reset_index()

    # Sort data chronologically before computing moving average
    mean_sst = mean_sst.sort_values('time')

    # Compute Moving Average
    mean_sst['SST_MA'] = mean_sst['sst'].rolling(window=window_size, min_periods=1).mean()

    # Create interactive line plot
    fig = px.line(mean_sst, x='time', y=['sst', 'SST_MA'],
                  labels={'value': 'SST (°C)', 'variable': 'Legend'},
                  title=f'Niño 3.4 Region Mean SST with Moving Average ({start_year} to {end_year})')

    # Update layout for interactivity
    fig.update_layout(
        xaxis=dict(title='Time', showgrid=True),
        yaxis=dict(title='SST (°C)', showgrid=True),
        hovermode="x unified"
    )

    return fig.to_json()


def precipitation_bar(start_year, end_year):
    """
    Plots the average monthly precipitation in India as a bar chart using Plotly.

    Parameters:
        start_year (int): Start year.
        end_year (int): End year.
    """
    # Define the latitude and longitude range for the Indian region
    lat_range = [6.5, 38.5]
    lon_range = [66.5, 100.0]

    # Select the data within the specified lat/lon range
    precip_data = dp['precip'].sel(lat=slice(lat_range[0], lat_range[1]), lon=slice(lon_range[0], lon_range[1]))

    # Filter the data for the selected years
    precip_data_year_range = precip_data.sel(time=slice(str(start_year), str(end_year)))

    # Calculate the average precipitation for each month across the selected years
    monthly_avg_precip = precip_data_year_range.groupby('time.month').mean(dim='time')

    # Sum the precipitation over lat and lon for each month
    monthly_precip_sum = monthly_avg_precip.sum(dim=['lat', 'lon'])

    # Plot the bar chart using Plotly
    fig = go.Figure()

    fig.add_trace(go.Bar(
        x=np.arange(1, 13),
        y=monthly_precip_sum.values,
        marker=dict(color='skyblue'),
        textposition='auto'
    ))

    # Update layout of the plot
    fig.update_layout(
        title=f"Average Monthly Precipitation in India ({start_year} - {end_year})",
        xaxis_title="Month",
        yaxis_title="Average Precipitation (mm)",
        xaxis=dict(tickmode='array', tickvals=np.arange(1, 13), ticktext=["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"])
    )

    return fig.to_json()


def precipitation_pie(start_year, end_year):
    """
    Plots the percentage of precipitation in different homogeneous regions of India as a pie chart using Plotly.

    Parameters:
        start_year (int): Start year.
        end_year (int): End year.
    """
    # Define the latitude and longitude range for the Indian region
    lat_range = [6.5, 38.5]
    lon_range = [66.5, 100.0]

    # Select the data within the specified lat/lon range
    precip_data = dp['precip'].sel(lat=slice(lat_range[0], lat_range[1]), lon=slice(lon_range[0], lon_range[1]))

    # Filter the data for the selected years
    precip_data_year_range = precip_data.sel(time=slice(str(start_year), str(end_year)))

    # Calculate the total precipitation for the selected years (across the whole region)
    total_precip = precip_data_year_range.sum(dim=['lat', 'lon', 'time']).values.item()

    # Define the homogeneous regions with their latitude and longitude ranges
    regions = {
        "North West India": {"lat_range": [25, 37], "lon_range": [69, 79]},
        "South India": {"lat_range": [8, 16], "lon_range": [75, 81]},  # SPIN region
        "North East India": {"lat_range": [25, 28], "lon_range": [88, 97]},
        "Central India": {"lat_range": [21, 24], "lon_range": [75, 81]},
    }

    # Calculate the precipitation for each region over the selected years
    region_precip = {}
    for region, bounds in regions.items():
        region_precip_data = precip_data_year_range.sel(lat=slice(bounds['lat_range'][0], bounds['lat_range'][1]),
                                                      lon=slice(bounds['lon_range'][0], bounds['lon_range'][1]))
        # Sum over the latitude, longitude, and time and store the value directly
        region_precip[region] = region_precip_data.sum(dim=['lat', 'lon', 'time']).values.item()

    # Calculate the percentage of precipitation in each region
    region_percentages = {region: (precip / total_precip) * 100 for region, precip in region_precip.items()}

    # Create the pie chart using Plotly
    fig = go.Figure()

    fig.add_trace(go.Pie(
        labels=list(region_percentages.keys()),
        values=list(region_percentages.values()),
        marker=dict(colors=['cyan', 'safetyorange', 'yellowgreen', 'magenta']),
        textinfo='percent+label',
    ))

    # Update layout of the plot
    fig.update_layout(
        title=f"Percentage of Precipitation in Different Homogeneous Regions of India ({start_year} - {end_year})",
    )

    return fig.to_json()

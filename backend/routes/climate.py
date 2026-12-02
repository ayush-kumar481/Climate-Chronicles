from flask import Blueprint, jsonify, request

from services.climate_analysis import (
    BACKEND_DIR,
    clean_json,
    dp,
    griddata,
    gpd,
    go,
    lats,
    lons,
    np,
    plot_mean_sst_anomaly_plotly,
    plot_moving_avg_sst,
    plot_precip_anomaly_plotly,
    precipitation_bar,
    precipitation_pie,
    sst_anom,
)

bp = Blueprint("climate", __name__)

@bp.route('/plot_global_precip', methods=['POST', 'OPTIONS'])
def plot_global_precipitation():
    if request.method == 'OPTIONS':
        return '', 204
    try:
        data = request.get_json()
        year = int(data.get('year', 2020))
        month = int(data.get('month', 1))

        print(f"Processing request for year: {year}, month: {month}")

        # Convert dataset longitudes from [0, 360] to [-180, 180]
        dp_converted = dp.assign_coords(lon=(((dp.lon + 180) % 360) - 180)).sortby('lon')

        # Compute climatology with error checking
        try:
            climatology = dp_converted['precip'].groupby('time.month').mean('time')
            selected_time = dp_converted['precip'].sel(time=f'{year}-{month:02d}')
            if selected_time.isnull().all():
                return jsonify({"error": "No data available for selected time period"}), 404
                
            anomaly = selected_time - climatology.sel(month=month)
            anomaly = anomaly.sel(lat=slice(-90, 90), lon=slice(-180, 180)).squeeze()
        except Exception as e:
            print(f"Error in data processing: {str(e)}")
            return jsonify({"error": f"Error processing climate data: {str(e)}"}), 500

        # Create interpolation grid
        new_lon = np.linspace(-180, 180, 400).tolist()  # Convert to list
        new_lat = np.linspace(-90, 90, 200).tolist()    # Convert to list
        lon_grid, lat_grid = np.meshgrid(new_lon, new_lat)

        # Prepare and interpolate data with error checking
        try:
            lon_vals, lat_vals = np.meshgrid(anomaly.lon.values, anomaly.lat.values)
            points = np.column_stack((lon_vals.ravel(), lat_vals.ravel()))
            values = anomaly.values.ravel()
            
            # Check for NaN values
            if np.isnan(values).all():
                return jsonify({"error": "All values are NaN"}), 500
                
            anomaly_interp = griddata(points, values, (lon_grid, lat_grid), method='linear')
            # Convert interpolated data to list and handle NaN values
            anomaly_interp = np.nan_to_num(anomaly_interp, nan=0).tolist()
        except Exception as e:
            print(f"Error in interpolation: {str(e)}")
            return jsonify({"error": f"Error in data interpolation: {str(e)}"}), 500

        # Create figure
        fig = go.Figure()
        
        # Add heatmap with error checking
        try:
            fig.add_trace(go.Heatmap(
                z=anomaly_interp,
                x=new_lon,
                y=new_lat,
                colorscale='RdBu_r',
                zmin=-5,
                zmax=5,
                colorbar=dict(title='Precipitation Anomaly')
            ))
        except Exception as e:
            print(f"Error creating heatmap: {str(e)}")
            return jsonify({"error": f"Error creating visualization: {str(e)}"}), 500

        # Load world boundaries with error checking
        try:
            shapefile = gpd.read_file(BACKEND_DIR / "Shape File World" / "world-administrative-boundaries.shp")
            if shapefile is None or shapefile.empty:
                print("Warning: Empty or missing shapefile")
        except Exception as e:
            print(f"Error loading shapefile: {str(e)}")
            pass
        else:
            for _, shape in shapefile.iterrows():
                if shape.geometry is not None:
                    try:
                        if shape.geometry.geom_type == "Polygon":
                            x, y = shape.geometry.exterior.xy
                            fig.add_trace(go.Scatter(
                                x=list(x), 
                                y=list(y), 
                                mode='lines', 
                                line=dict(color='black'), 
                                showlegend=False
                            ))
                        elif shape.geometry.geom_type == "MultiPolygon":
                            for polygon in shape.geometry.geoms:
                                x, y = polygon.exterior.xy
                                fig.add_trace(go.Scatter(
                                    x=list(x), 
                                    y=list(y), 
                                    mode='lines', 
                                    line=dict(color='black'), 
                                    showlegend=False
                                ))
                    except Exception as e:
                        print(f"Error processing boundary: {str(e)}")
                        continue

        # Update layout
        fig.update_layout(
            title=f'Global Precipitation Anomaly for {year}-{month:02d}',
            xaxis_title='Longitude',
            yaxis_title='Latitude',
            width=1200,
            height=600,
            hovermode='closest'
        )

        # Convert the figure to a JSON-serializable format
        fig_dict = fig.to_dict()
        return jsonify(clean_json(fig_dict))
    except Exception as e:
        print(f"Unhandled error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@bp.route('/plot_sst', methods=['POST'])
def plot_sst_anomaly():
    data = request.get_json()
    start_year_month = data.get('start_year_month', '2020-01')
    end_year_month = data.get('end_year_month', '2020-12')
    plot_json = plot_mean_sst_anomaly_plotly(start_year_month, end_year_month, sst_anom, lons, lats)
    return jsonify({"plot": plot_json})

@bp.route('/plot_precip', methods=['POST', 'OPTIONS'])
def plot_precipitation_anomaly():
    if request.method == 'OPTIONS':
        return '', 204
    try:
        data = request.get_json()
        year = int(data.get('year', 2020))
        month = int(data.get('month', 1))

        plot_data = plot_precip_anomaly_plotly(year, month)
        if plot_data is None:
            return jsonify({"error": "Failed to generate plot"}), 500

        return jsonify(plot_data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@bp.route('/plot_moving_avg_sst', methods=['POST'])
def plot_moving_avg_sst_route():
    data = request.get_json()
    start_year = int(data.get('start_year', 1981))
    end_year = int(data.get('end_year', 2020))
    window_size = int(data.get('window_size', 30))
    print(f"Plotting SST for period: {start_year}-{end_year}")  # Debug print
    plot_json = plot_moving_avg_sst(start_year, end_year, window_size)
    return jsonify({"plot": plot_json})

@bp.route('/plot_precip_bar', methods=['POST'])
def plot_precip_bar_route():
    data = request.get_json()
    start_year = int(data.get('start_year', 1981))
    end_year = int(data.get('end_year', 2020))
    plot_json = precipitation_bar(start_year, end_year)
    return jsonify({"plot": plot_json})

@bp.route('/plot_precip_pie', methods=['POST'])
def plot_precip_pie_route():
    data = request.get_json()
    start_year = int(data.get('start_year', 1981))
    end_year = int(data.get('end_year', 2020))
    plot_json = precipitation_pie(start_year, end_year)
    return jsonify({"plot": plot_json})

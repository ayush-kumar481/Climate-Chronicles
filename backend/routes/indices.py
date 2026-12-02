from flask import Blueprint, jsonify, request

from dmi import DMI_bar_plot, DMIheatmap, DMItimeSeries, DMI_seasonal, past10YearsDMIValues
from oni import ONI_bar_plot, ONIheatmap, ONItimeSeries, ONI_seasonal, past10YearsONIValues
from oni_vs_dmi import DMI_vs_ONI_bar_plot, ONI_vs_DMI_seasonal, ONIvsDMItimeSeries

bp = Blueprint("indices", __name__)

@bp.route('/get_plot', methods=['GET', 'POST'])
def get_plot():
    try:
        if request.method == "POST":
            form_input = request.get_json()
            if not form_input:
                return jsonify({'error': 'No input data provided'}), 400
                
            year = form_input.get('year')
            month = form_input.get('month')
            
            if not year or not month:
                return jsonify({'error': 'Year and month are required'}), 400
                
            print(f"Processing request for year: {year}, month: {month}")
            
            # Generate all plots with error handling
            try:
                url1 = ONI_bar_plot(year, month)
                url2 = ONIheatmap()
                url3 = past10YearsONIValues(year)
                url4 = ONItimeSeries()
                url5 = DMI_bar_plot(year, month)
                url6 = DMIheatmap()
                url7 = past10YearsDMIValues(year) 
                url8 = DMItimeSeries()
                url9 = DMI_vs_ONI_bar_plot(year, month)
                url10 = ONIvsDMItimeSeries()
                url11 = ONI_seasonal(year, month)
                url12 = DMI_seasonal(year, month)
                url13 = ONI_vs_DMI_seasonal(year, month)
            except Exception as e:
                print(f"Error generating plots: {str(e)}")
                return jsonify({'error': f'Error generating plots: {str(e)}'}), 500
            
            response_data = {
                'oni_barPlot': url1,
                'oni_heatMap': url2,
                'oni_past_10_years': url3,
                'oni_timeSeries': url4,
                'dmi_barPlot': url5,
                'dmi_heatMap': url6,
                'dmi_past_10_years': url7,
                'dmi_timeSeries': url8,
                'oni_vs_dmi_barPlot': url9,
                'oni_vs_dmi_timeSeries': url10,
                'oni_seasonal': url11,
                'dmi_seasonal': url12,
                'oni_vs_dmi_seasonal': url13
            }
            
            return jsonify(response_data)
        else:
            return jsonify({'message': 'Please send a POST request with year and month.'}), 405
            
    except Exception as e:
        print(f"Unexpected error: {str(e)}")
        return jsonify({'error': f'Server error: {str(e)}'}), 500

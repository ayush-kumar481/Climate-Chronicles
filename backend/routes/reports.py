import os
import time
from io import BytesIO

from flask import Blueprint, jsonify, request, send_file
from PIL import Image
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Image as RLImage, Paragraph, SimpleDocTemplate, Spacer
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service

bp = Blueprint("reports", __name__)

@bp.route('/generate_report', methods=['POST'])
def generate_report():
    try:
        data = request.get_json()
        urls = data.get('urls', [])
        month = data.get('month', '')
        year = data.get('year', '')
        plot_titles = data.get('plotTitles', {})
        sst_plot = data.get('sstPlot', None)

        if not urls:
            return jsonify({'error': 'No URLs provided'}), 400

        # Setup Chrome options for headless browser
        chrome_options = Options()
        chrome_options.add_argument('--headless')
        chrome_options.add_argument('--no-sandbox')
        chrome_options.add_argument('--disable-dev-shm-usage')
        chrome_options.add_argument('--window-size=1200,800')
        chrome_bin = os.environ.get('CHROME_BIN')
        if chrome_bin:
            chrome_options.binary_location = chrome_bin

        # Create PDF document
        pdf_buffer = BytesIO()
        doc = SimpleDocTemplate(
            pdf_buffer,
            pagesize=letter,
            rightMargin=72,
            leftMargin=72,
            topMargin=72,
            bottomMargin=72
        )

        # Create story for PDF
        story = []
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=24,
            spaceAfter=30
        )
        
        section_style = ParagraphStyle(
            'SectionTitle',
            parent=styles['Heading2'],
            fontSize=18,
            spaceAfter=20
        )

        # Add main title
        title = Paragraph(f"Climate Analysis Report for {month} {year}", title_style)
        story.append(title)
        story.append(Spacer(1, 12))

        # Initialize webdriver
        driver = webdriver.Chrome(
            options=chrome_options,
            service=Service(os.environ['CHROMEDRIVER_PATH']) if os.environ.get('CHROMEDRIVER_PATH') else Service()
        )

        try:
            # First handle SST plot if available
            if sst_plot:
                section_title = Paragraph("Sea Surface Temperature Analysis", section_style)
                story.append(section_title)
                story.append(Spacer(1, 6))
                
                # Process SST plot
                try:
                    driver.get(sst_plot)
                    time.sleep(2)
                    screenshot = driver.get_screenshot_as_png()
                    img = Image.open(BytesIO(screenshot))
                    
                    if img.mode != 'RGB':
                        img = img.convert('RGB')
                    
                    img_buffer = BytesIO()
                    img.save(img_buffer, format='JPEG', quality=85)
                    img_buffer.seek(0)
                    
                    img = RLImage(img_buffer, width=6*inch, height=4*inch)
                    story.append(img)
                    story.append(Spacer(1, 12))
                except Exception as e:
                    print(f"Error processing SST plot: {str(e)}")

            # Process other plots with correct titles
            current_section = ''
            for i, url in enumerate(urls):
                try:
                    # Determine plot section and title
                    if i < 5:
                        section = "ONI Analysis"
                        title = plot_titles['oni'][i]
                    elif i < 10:
                        section = "DMI Analysis"
                        title = plot_titles['dmi'][i-5]
                    else:
                        section = "Combined ONI and DMI Analysis"
                        title = plot_titles['combined'][i-10]
                    
                    # Add section header if changed
                    if section != current_section:
                        current_section = section
                        section_header = Paragraph(section, section_style)
                        story.append(section_header)
                        story.append(Spacer(1, 6))
                    
                    # Add plot title
                    plot_title = Paragraph(title, styles['Heading3'])
                    story.append(plot_title)
                    story.append(Spacer(1, 6))
                    
                    # Process plot
                    driver.get(url)
                    time.sleep(2)
                    screenshot = driver.get_screenshot_as_png()
                    img = Image.open(BytesIO(screenshot))
                    
                    if img.mode != 'RGB':
                        img = img.convert('RGB')
                    
                    img_buffer = BytesIO()
                    img.save(img_buffer, format='JPEG', quality=85)
                    img_buffer.seek(0)
                    
                    img = RLImage(img_buffer, width=6*inch, height=4*inch)
                    story.append(img)
                    story.append(Spacer(1, 12))
                    
                except Exception as e:
                    print(f"Error processing plot {i}: {str(e)}")
                    error_text = Paragraph(f"Error including plot: {str(e)}", styles['Normal'])
                    story.append(error_text)
                    story.append(Spacer(1, 12))
                    continue

        finally:
            driver.quit()

        # Build PDF
        doc.build(story)
        pdf_buffer.seek(0)
        
        return send_file(
            pdf_buffer,
            mimetype='application/pdf',
            as_attachment=True,
            download_name=f'climate_report_{year}_{month}.pdf'
        )

    except Exception as e:
        print(f"Error generating report: {str(e)}")
        return jsonify({'error': str(e)}), 500

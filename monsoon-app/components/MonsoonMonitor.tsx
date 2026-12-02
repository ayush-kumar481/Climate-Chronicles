"use client"

import { useState } from "react"
import type { Figure } from "react-plotly.js"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DownloadIcon, InfoIcon, Loader2 } from "lucide-react"
import { jsPDF } from "jspdf"
import html2canvas from "html2canvas"
import { apiUrl } from "@/lib/api"
import { MapDisplay } from "./monsoon-monitor/MapViews"
import { ChartDisplay, CompareDisplay } from "./monsoon-monitor/ClimateCharts"

const weatherData = {
  rainfall: [
    { month: "Jan", value: 50 },
    { month: "Feb", value: 60 },
    { month: "Mar", value: 70 },
    { month: "Apr", value: 80 },
    { month: "May", value: 90 },
  ],
  sst: [
    { month: "Jan", value: 25 },
    { month: "Feb", value: 26 },
    { month: "Mar", value: 27 },
    { month: "Apr", value: 28 },
    { month: "May", value: 29 },
  ],
}

export function MonsoonMonitor() {
  const [selectedAttribute, setSelectedAttribute] = useState<"rainfall" | "sst" | "compare">("rainfall");
  const [selectedChartType, setSelectedChartType] = useState<"line" | "bar" | "pie">("line");
  const [chartStartYear, setChartStartYear] = useState("1981");
  const [chartEndYear, setChartEndYear] = useState("2020");
  const [loading, setLoading] = useState(false);
  const [plotData, setPlotData] = useState<Figure | null>(null);
  const [error, setError] = useState("");
  const [activeMapType, setActiveMapType] = useState<"regional" | "global">("regional");
  const [, setIsGeneratingReport] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState('idle'); // new state for download status



  const yearOptions = Array.from({ length: 2024 - 1980 + 1 }, (_, i) => 1980 + i);

  const capturePlot = async (elementId: string, title: string) => {
    const element = document.getElementById(elementId);
    if (!element) return null;

    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        logging: false,
        useCORS: true
      });

      return {
        title,
        dataUrl: canvas.toDataURL('image/png')
      };
    } catch (error) {
      console.error(`Error capturing ${title}:`, error);
      return null;
    }
  };

  
  const generateReport = async () => {
    setIsGeneratingReport(true);
    setDownloadStatus('downloading');

    try {
      const plotIds = [
        { id: 'rainfall-plot', title: 'Rainfall Map' },
        { id: 'sst-plot', title: 'Sea Surface Temperature Map' },
        { id: 'trend-chart', title: 'Weather Attribute Trends' }
      ];

      // Show processing message
      setDownloadStatus('processing');

      // Capture all plots
      const validPlots = (await Promise.all(
        plotIds.map(({ id, title }) => capturePlot(id, title))
      )).filter(plot => plot !== null);

      // Show generating PDF message
      setDownloadStatus('generating');

      // Create PDF
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 20;
      const imageWidth = pageWidth - (2 * margin);

      // Add title
      pdf.setFontSize(20);
      pdf.text('Monsoon Monitor Report', pageWidth / 2, margin, { align: 'center' });

      // Add date
      pdf.setFontSize(12);
      pdf.text(`Generated on: ${new Date().toLocaleDateString()}`, margin, margin + 10);

      let yPosition = margin + 20;

      // Add each plot to the PDF
      for (let i = 0; i < validPlots.length; i++) {
        const plot = validPlots[i];

        // Add new page if needed
        if (yPosition + 100 > pageHeight) {
          pdf.addPage();
          yPosition = margin;
        }

        // Add plot title
        pdf.setFontSize(14);
        pdf.text(plot.title, margin, yPosition);
        yPosition += 10;

        // Add plot image
        const imageHeight = (imageWidth * 0.6); // Maintain aspect ratio
        pdf.addImage(
          plot.dataUrl,
          'PNG',
          margin,
          yPosition,
          imageWidth,
          imageHeight
        );
        yPosition += imageHeight + 20;
      }

      // Add statistics section
      pdf.addPage();
      pdf.setFontSize(16);
      pdf.text('Weather Statistics', margin, margin);

      const stats = [
        { title: 'Rainfall', avg: '70 mm', max: '90 mm', min: '50 mm' },
        { title: 'SST', avg: '27°C', max: '29°C', min: '25°C' },
        ];

      let statsY = margin + 20;
      stats.forEach(stat => {
        pdf.setFontSize(14);
        pdf.text(stat.title, margin, statsY);
        pdf.setFontSize(12);
        pdf.text(`Average: ${stat.avg}`, margin + 10, statsY + 7);
        pdf.text(`Maximum: ${stat.max}`, margin + 10, statsY + 14);
        pdf.text(`Minimum: ${stat.min}`, margin + 10, statsY + 21);
        statsY += 35;
      });

      // Show downloading message
      setDownloadStatus('saving');
      
      // Save the PDF
      pdf.save('monsoon-monitor-report.pdf');
      
      // Reset status after short delay to show completion
      setTimeout(() => {
        setDownloadStatus('idle');
      }, 1000);

    } catch (error) {
      console.error('Error generating report:', error);
      alert('Failed to generate report. Please try again.');
      setDownloadStatus('error');
    } finally {
      setIsGeneratingReport(false);
    }
  };


  const getButtonText = () => {
    switch (downloadStatus) {
      case 'downloading':
        return 'Initializing Download...';
      case 'processing':
        return 'Processing Charts...';
      case 'generating':
        return 'Generating PDF...';
      case 'saving':
        return 'Saving Report...';
      case 'error':
        return 'Download Failed';
      default:
        return 'Download Report';
    }
  };

  
  const fetchChartData = async () => {
    setLoading(true);
    setError("");
    try {
      let endpoint = "";
      if (selectedChartType === "line") {
        endpoint = "/plot_moving_avg_sst";
      } else if (selectedChartType === "bar") {
        endpoint = "/plot_precip_bar";
      } else if (selectedChartType === "pie") {
        endpoint = "/plot_precip_pie";
      }

      const response = await fetch(apiUrl(endpoint), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          start_year: parseInt(chartStartYear),
          end_year: parseInt(chartEndYear)
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch chart data");
      }

      const data = await response.json();
      setPlotData(JSON.parse(data.plot));
    } catch (err) {
      setError("Failed to fetch chart data. Please try again.");
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-sky-50">
      <main className="flex-1 overflow-y-auto py-8 px-6 lg:px-8">
        <div className="container mx-auto grid gap-8 lg:grid-cols-2">
          {/* Map Card */}
          <Card className="col-span-2 bg-white shadow-lg relative">
            <CardHeader className="bg-sky-100">
              <CardTitle className="text-2xl">Monsoon Monitoring: Understanding India&apos;s Climate Patterns</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <Tabs value={selectedAttribute} onValueChange={(value) => setSelectedAttribute(value as typeof selectedAttribute)}>
                <TabsList className="bg-sky-100 mb-6">
                  <TabsTrigger value="rainfall" className="data-[state=active]:bg-sky-500 data-[state=active]:text-white text-lg py-2 px-4">
                    Rainfall
                  </TabsTrigger>
                  <TabsTrigger value="sst" className="data-[state=active]:bg-sky-500 data-[state=active]:text-white text-lg py-2 px-4">
                    SST
                  </TabsTrigger>
                  <TabsTrigger value="compare" className="data-[state=active]:bg-sky-500 data-[state=active]:text-white text-lg py-2 px-4">
                    Compare
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="rainfall">
                  <div>
                    <Tabs value={activeMapType} onValueChange={(value) => setActiveMapType(value as typeof activeMapType)}>
                      <TabsList className="bg-sky-100 mb-6">

                        <TabsTrigger
                          value="global"
                          className="data-[state=active]:bg-sky-500 data-[state=active]:text-white text-lg py-2 px-4"
                        >
                          Global
                        </TabsTrigger>
                        <TabsTrigger
                          value="regional"
                          className="data-[state=active]:bg-sky-500 data-[state=active]:text-white text-lg py-2 px-4"
                        >
                          Regional
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                    <MapDisplay mapType="rainfall" activeMapType={activeMapType} />
                  </div>
                </TabsContent>

                {/* SST Tab Content */}
                <TabsContent value="sst">
                  <MapDisplay mapType="sst" />
                </TabsContent>

                {/* Compare Tab Content */}
                <TabsContent value="compare">
                  <CompareDisplay />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Charts Card */}
          <Card className="col-span-2 bg-white shadow-lg">
            <CardHeader className="bg-sky-100">
              <CardTitle className="text-2xl">Weather Attribute Trends</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="mb-6 grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="font-medium">Start Year</p>
                  <Select value={chartStartYear} onValueChange={setChartStartYear}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Start Year" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px] overflow-y-auto">
                      {yearOptions.map((y) => (
                        <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <p className="font-medium">End Year</p>
                  <Select value={chartEndYear} onValueChange={setChartEndYear}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="End Year" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px] overflow-y-auto">
                      {yearOptions.map((y) => (
                        <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Tabs value={selectedChartType} onValueChange={(value) => setSelectedChartType(value as typeof selectedChartType)}>
                <TabsList className="bg-sky-100 mb-6">
                  <TabsTrigger value="line" className="data-[state=active]:bg-sky-500 data-[state=active]:text-white text-lg py-2 px-4">
                    ENSO Trend
                  </TabsTrigger>
                  <TabsTrigger value="bar" className="data-[state=active]:bg-sky-500 data-[state=active]:text-white text-lg py-2 px-4">
                    Monthly Precipitation
                  </TabsTrigger>
                  <TabsTrigger value="pie" className="data-[state=active]:bg-sky-500 data-[state=active]:text-white text-lg py-2 px-4">
                    Regional Distribution
                  </TabsTrigger>
                </TabsList>

                <Button
                  onClick={fetchChartData}
                  disabled={loading}
                  className="w-full mb-6 bg-sky-600 text-white hover:bg-sky-700"
                >
                  {loading ? "Loading..." : "Generate Chart"}
                </Button>

                {error ? (
                  <div className="text-red-500 text-center p-4">{error}</div>
                ) : (
                  <TabsContent value={selectedChartType}>
                    <ChartDisplay
                      chartType={selectedChartType}
                      data={weatherData[selectedAttribute === "sst" ? "sst" : "rainfall"]}
                      plotData={plotData}
                      loading={loading}
                    />
                  </TabsContent>
                )}
              </Tabs>
            </CardContent>
          </Card>

          {/* Statistics Card */}
          <Card className="bg-white shadow-lg col-span-2 lg:col-span-1">
            <CardHeader className="bg-sky-100">
              <CardTitle className="text-2xl">Statistics</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-6">
                <div className="bg-blue-50 p-4 rounded-md">
                  <h3 className="font-semibold text-blue-800 text-xl mb-2">Rainfall</h3>
                  <p className="text-lg">Average: 70 mm</p>
                  <p className="text-lg">Maximum: 90 mm</p>
                  <p className="text-lg">Minimum: 50 mm</p>
                </div>
                <div className="bg-green-50 p-4 rounded-md">
                  <h3 className="font-semibold text-green-800 text-xl mb-2">SST</h3>
                  <p className="text-lg">Average: 27°C</p>
                  <p className="text-lg">Maximum: 29°C</p>
                  <p className="text-lg">Minimum: 25°C</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="py-6 px-6 lg:px-8 bg-sky-800 text-white">
        <div className="container mx-auto flex flex-col lg:flex-row items-center justify-between">
          <div className="flex items-center space-x-4 mb-4 lg:mb-0">
            <InfoIcon className="text-sky-300 w-6 h-6" />
            <span className="text-lg">Data sourced from Indian Meteorological Department</span>
          </div>
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              className="bg-sky-700 text-white hover:bg-sky-600 text-lg py-2 px-4"
              onClick={() => alert('Export data functionality to be implemented')}
            >
              <DownloadIcon className="mr-2 h-5 w-5" />
              Export Data
            </Button>
            <Button
              variant="outline"
              className={`bg-sky-700 text-white hover:bg-sky-600 text-lg py-2 px-4 min-w-[200px] ${
                downloadStatus !== 'idle' ? 'animate-pulse' : ''
              }`}
              onClick={generateReport}
              disabled={downloadStatus !== 'idle'}
            >
              {downloadStatus !== 'idle' && (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              )}
              {downloadStatus === 'idle' && (
                <DownloadIcon className="mr-2 h-5 w-5" />
              )}
              {getButtonText()}
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}

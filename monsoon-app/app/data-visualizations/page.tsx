
'use client'

import { useState } from 'react'
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { apiUrl, backendUrl } from '@/lib/api'
import { MapDisplay } from "@/components/data-visualizations/SSTAnalysis"
const monthMapping: { [key: string]: number } = {
  'January': 1,
  'February': 2,
  'March': 3,
  'April': 4,
  'May': 5,
  'June': 6,
  'July': 7,
  'August': 8,
  'September': 9,
  'October': 10,
  'November': 11,
  'December': 12,
};

const URL = apiUrl("/get_plot")

export default function DataVisualizations() {

  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [allUrls, setAllUrls] = useState<string[]>([]);
  const [selectedPlot, setSelectedPlot] = useState('ONI_Plots')
  const [sstPlotData] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);


  const handleSubmit = async () => {
    const monthInt = month ? monthMapping[month] : null;
    const yearInt = year ? parseInt(year) : null;

    if (!monthInt || !yearInt) {
      alert("Please select both month and year");
      return;
    }

    const jsonData = {
      month: monthInt,
      year: yearInt,
    };

    try {
      // Show loading state
      setAllUrls([]);

      const response = await fetch(URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Add any additional headers your backend expects
        },
        body: JSON.stringify(jsonData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const urls = await response.json();
      console.log("Received URLs:", urls);

      if (!urls || typeof urls !== 'object') {
        throw new Error("Invalid response format from server");
      }

      const allUrls = [
        urls.oni_barPlot,
        urls.oni_seasonal,
        urls.oni_heatMap,
        urls.oni_past_10_years,
        urls.oni_timeSeries,
        urls.dmi_barPlot,
        urls.dmi_seasonal,
        urls.dmi_heatMap,
        urls.dmi_past_10_years,
        urls.dmi_timeSeries,
        urls.oni_vs_dmi_barPlot,
        urls.oni_vs_dmi_timeSeries,
        urls.oni_vs_dmi_seasonal
      ].filter(url => url); // Filter out any null/undefined URLs

      setAllUrls(allUrls.map(backendUrl));

    } catch (error) {
      console.error("Error fetching data:", error);
      const message = error instanceof Error ? error.message : String(error);
      alert(`Failed to fetch data: ${message}`);
    }
  };

  const handleDownloadReport = async () => {
    try {
      setIsDownloading(true);
      
      // Get all iframe URLs that are currently displayed
      const iframeUrls = [];
      const currentTab = selectedPlot;
      
      if (sstPlotData) {
        iframeUrls.push(sstPlotData);
      }
      
      if (currentTab === 'ONI_Plots') {
        iframeUrls.push(...allUrls.slice(0, 5)
          .filter(Boolean)
          .map(backendUrl));
      } else if (currentTab === 'DMI_Plots') {
        iframeUrls.push(...allUrls.slice(5, 10)
          .filter(Boolean)
          .map(backendUrl));
      } else if (currentTab === 'ONI_vs_DMI_Plots') {
        iframeUrls.push(...allUrls.slice(10, 13)
          .filter(Boolean)
          .map(backendUrl));
      }
  
      if (iframeUrls.length === 0) {
        alert('Please generate plots before downloading the report');
        setIsDownloading(false);
        return;
      }
  
      const response = await fetch(apiUrl("/generate_report"), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          urls: iframeUrls,
          month: month,
          year: year,
          sstPlot: sstPlotData ? sstPlotData : null,
          plotTitles: {
            sst: "Sea Surface Temperature Analysis",
            oni: [
              "ONI Bar Plot",
              "ONI Heatmap",
              "ONI Past 10 Years Values",
              "ONI Time Series",
              "ONI Seasonal Analysis"
            ],
            dmi: [
              "DMI Bar Plot",
              "DMI Heatmap",
              "DMI Past 10 Years Values",
              "DMI Time Series",
              "DMI Seasonal Analysis"
            ],
            combined: [
              "ONI vs DMI Bar Plot",
              "ONI vs DMI Time Series",
              "ONI vs DMI Seasonal Analysis"
            ]
          }
        })
      });
  
      if (!response.ok) {
        throw new Error('Failed to generate report');
      }
  
      const blob = await response.blob();
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `climate_report_${year}_${month}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
  
    } catch (error) {
      console.error('Error downloading report:', error);
      alert('Failed to download report. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };


  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-sky-200 py-12">
      <div className="container mx-auto px-4">
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Explore Climate Data Like Never Before</h1>
          <p className="text-xl text-gray-600">Uncover insights through interactive visualizations of climate patterns</p>
        </header>

        <div className="bg-white p-6 rounded-lg shadow-md mb-8">
          <h2 className="text-2xl font-semibold mb-4">Sea Surface Temperature Analysis</h2>
          <MapDisplay />
        </div>

        {/* Month and Year Selector */}
        <div className="mb-8 text-center">
          <div className="flex justify-center space-x-4">
            <div className="w-40">
              <label htmlFor="year" className="block text-lg text-gray-600 mb-2"></label>
              <select
                id="year"
                className="w-full p-2 border border-gray-300 rounded"
                onChange={(e) => setYear(e.target.value)}
              >
                <option value="">Select Year</option>
                {["1950", "1951", "1952", "1953", "1954",
                  "1955", "1956", "1957", "1958", "1959",
                  "1960", "1961", "1962", "1963", "1964",
                  "1965", "1966", "1967", "1968", "1969",
                  "1970", "1971", "1972", "1973", "1974",
                  "1975", "1976", "1977", "1978", "1979",
                  "1980", "1981", "1982", "1983", "1984",
                  "1985", "1986", "1987", "1988", "1989",
                  "1990", "1991", "1992", "1993", "1994",
                  "1995", "1996", "1997", "1998", "1999",
                  "2000", "2001", "2002", "2003", "2004",
                  "2005", "2006", "2007", "2008", "2009",
                  "2010", "2011", "2012", "2013", "2014",
                  "2015", "2016", "2017", "2018", "2019",
                  "2020", "2021", "2022", "2023", "2024"]
                  .map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
              </select>
            </div>
            <div className="w-40">
              <label htmlFor="month" className="block text-lg text-gray-600 mb-2"></label>
              <select
                id="month"
                className="w-full p-2 border border-gray-300 rounded"
                onChange={(e) => setMonth(e.target.value)}
              >
                <option value="">Select Month</option>
                {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((month, index) => (
                  <option key={index} value={month}>{month}</option>
                ))}
              </select>
            </div>
            <div className="w-40">
              <label htmlFor="submit" className="block text-lg text-gray-600 mb-2"></label>
              <Button id="submit" onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700 w-full p-2 border border-gray-300 rounded">
                Submit
              </Button>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <Tabs defaultValue="ONI_Plots" className="w-full" onValueChange={setSelectedPlot}>
            <TabsList className="grid w-full grid-cols-3 lg:max-w-[550px] mx-auto">
              <TabsTrigger value="ONI_Plots" className="text-lg">ONI Plots</TabsTrigger>
              <TabsTrigger value="DMI_Plots" className="text-lg">DMI Plots</TabsTrigger>
              <TabsTrigger value="ONI_vs_DMI_Plots" className="text-lg">ONI vs DMI Plots</TabsTrigger>
            </TabsList>
            <TabsContent value="ONI_Plots" className="mt-4">
              {allUrls.slice(0, 5).map((url, index) => (
                <div key={index} className="p-4 bg-white shadow rounded-lg">
                  <div className="relative h-[800px]">
                    <iframe
                      src={`${url}`}
                      title={`Plot ${index + 1}`}
                      className="w-[90%] my-[10px] mx-auto h-[800px] border-2 border-gray-300 rounded-lg shadow-lg"
                    />
                  </div>
                </div>
              ))}
            </TabsContent>
            <TabsContent value="DMI_Plots" className="mt-4">
              {allUrls.slice(5, 10).map((url, index) => (
                <div key={index} className="p-4 bg-white shadow rounded-lg">
                  <div className="relative h-[800px]">
                    <iframe
                      src={`${url}`}
                      title={`Plot ${index + 1}`}
                      className="w-[90%] my-[10px] mx-auto h-[800px] border-2 border-gray-300 rounded-lg shadow-lg"
                    />
                  </div>
                </div>
              ))}
            </TabsContent>
            <TabsContent value="ONI_vs_DMI_Plots" className="mt-4">
              {allUrls.slice(10, 13).map((url, index) => (
                <div key={index} className="p-4 bg-white shadow rounded-lg">
                  <div className="relative h-[800px]">
                    <iframe
                      src={`${url}`}
                      title={`Plot ${index + 1}`}
                      className="w-[90%] my-[10px] mx-auto h-[800px] border-2 border-gray-300 rounded-lg shadow-lg"
                    />
                  </div>
                </div>
              ))}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <section className="text-center">
        <Button
          onClick={handleDownloadReport}
          className="bg-blue-600 hover:bg-blue-700"
          disabled={allUrls.length === 0 || isDownloading}
        >
          {isDownloading ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Downloading...
            </div>
          ) : (
            'Download Report'
          )}
        </Button>
      </section>

    </div>

  )
}

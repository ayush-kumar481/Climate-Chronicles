"use client"

import { useEffect, useState } from "react"
import type { Figure } from "react-plotly.js"
import dynamic from "next/dynamic"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { apiUrl } from "@/lib/api"

const Plot = dynamic(() => import("react-plotly.js"), { ssr: false })

export const LoadingSpinner = ({
  text = "Generating map...",
  subText = "This may take a few moments...",
}: { text?: string; subText?: string }) => {
  return (
    <div className="absolute inset-0 z-10 backdrop-blur-sm flex flex-col items-center justify-center bg-white/80">
      <Loader2 className="w-12 h-12 text-sky-600 animate-spin mb-4" />
      <p className="text-lg text-sky-800 animate-pulse">{text}</p>
      <p className="text-sm text-sky-600 mt-2">{subText}</p>
    </div>
  );
};


export const MapDisplay = ({ mapType, activeMapType }: {
  mapType: "rainfall" | "sst";
  activeMapType?: "global" | "regional";
}) => {
  const [loading, setLoading] = useState(false);
  const [plot, setPlot] = useState<Figure | null>(null);
  const [error, setError] = useState("");
  const [year, setYear] = useState("2020");
  const [month, setMonth] = useState("1");
  const [startYear, setStartYear] = useState("2020");
  const [startMonth, setStartMonth] = useState("1");
  const [endYear, setEndYear] = useState("2020");
  const [endMonth, setEndMonth] = useState("12");

  useEffect(() => {
    setPlot(null);
  }, [activeMapType]);

  const yearOptions = Array.from({ length: 2024 - 1980 + 1 }, (_, i) => 1980 + i);
  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);

  const fetchPrecipitationPlot = async () => {
    setLoading(true);
    setError("");
    try {
      const endpoint = activeMapType === 'regional' ? '/plot_precip' : '/plot_global_precip';
      const response = await fetch(apiUrl(endpoint), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          year: parseInt(year),
          month: parseInt(month)
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch ${activeMapType} precipitation data`);
      }

      const data = await response.json();
      setPlot(data);
    } catch (err) {
      setError(`Failed to fetch ${activeMapType} precipitation data. Please try again.`);
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSSTPlot = async () => {
    setLoading(true);
    setError("");
    try {
      const startYearMonth = `${startYear}-${startMonth.padStart(2, "0")}`;
      const endYearMonth = `${endYear}-${endMonth.padStart(2, "0")}`;

      const response = await fetch(apiUrl("/plot_sst"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          start_year_month: startYearMonth,
          end_year_month: endYearMonth,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch SST plot");
      }

      const data = await response.json();
      setPlot(JSON.parse(data.plot));
    } catch (err) {
      setError("Failed to fetch SST data. Please try again.");
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  if (mapType === "rainfall") {
    return (
      <div className="flex flex-col items-center">
        <div className="mb-4 flex gap-4">
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select Year" />
            </SelectTrigger>
            <SelectContent className="max-h-[200px] overflow-y-auto">
              {yearOptions.map((y) => (
                <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select Month" />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((m) => (
                <SelectItem key={m} value={m.toString()}>
                  {new Date(2000, m - 1).toLocaleString('default', { month: 'long' })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            onClick={fetchPrecipitationPlot}
            disabled={loading}
            className="bg-sky-600 text-white hover:bg-sky-700"
          >
            {loading ? "Loading..." : "Generate Plot"}
          </Button>
        </div>

        <div className={activeMapType === "regional" ? "w-[700px] h-[700px]" : "w-full h-[500px]"}>
          <PlotDisplay
            loading={loading}
            plot={plot}
            error={error}
            type="rainfall"
            mapType={activeMapType}
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <p className="font-medium">Start Date</p>
          <div className="flex gap-2">
            <Select value={startYear} onValueChange={setStartYear}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Start Year" />
              </SelectTrigger>
              <SelectContent className="max-h-[200px] overflow-y-auto">
                {yearOptions.map((y) => (
                  <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={startMonth} onValueChange={setStartMonth}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Start Month" />
              </SelectTrigger>
              <SelectContent>
                {monthOptions.map((m) => (
                  <SelectItem key={m} value={m.toString()}>
                    {new Date(2000, m - 1).toLocaleString('default', { month: 'long' })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <p className="font-medium">End Date</p>
          <div className="flex gap-2">
            <Select value={endYear} onValueChange={setEndYear}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="End Year" />
              </SelectTrigger>
              <SelectContent className="max-h-[200px] overflow-y-auto">
                {yearOptions.map((y) => (
                  <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={endMonth} onValueChange={setEndMonth}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="End Month" />
              </SelectTrigger>
              <SelectContent>
                {monthOptions.map((m) => (
                  <SelectItem key={m} value={m.toString()}>
                    {new Date(2000, m - 1).toLocaleString('default', { month: 'long' })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button
          onClick={fetchSSTPlot}
          disabled={loading}
          className="bg-sky-600 text-white hover:bg-sky-700 col-span-2"
        >
          {loading ? "Loading..." : "Generate SST Plot"}
        </Button>
      </div>

      <PlotDisplay loading={loading} plot={plot} error={error} type="sst" />
    </div>
  );
};

export const PlotDisplay = ({ loading, plot, error, type, mapType }: {
  loading: boolean;
  plot: Figure | null;
  error: string;
  type?: "rainfall" | "sst";
  mapType?: "global" | "regional";
}) => {
  const getPlotLayout = () => {
    const baseLayout = {
      ...((plot?.layout as Record<string, unknown> | undefined) ?? {}),
      autosize: true,
      margin: { l: 50, r: 50, t: 50, b: 50 },
    };

    // For regional rainfall map, maintain square aspect ratio
    if (type === "rainfall" && mapType === "regional") {
      return {
        ...baseLayout,
        height: 500,
        width: 500,
      };
    }

    // For global rainfall and other maps, allow stretching
    return {
      ...baseLayout,
      height: 500,
      width: null, // Let it be responsive horizontally
    };
  };

  return (
    <div id={`${type}-plot`} className={`rounded-lg overflow-hidden relative bg-gray-100 ${type === "rainfall" && mapType === "regional"
      ? "h-[500px] w-[500px] mx-auto" // Center the regional map
      : "h-[500px] w-full" // Full width for other maps
      }`}>
      {loading ? (
        <LoadingSpinner
          text="Generating map..."
          subText="This may take a few moments..."
        />
      ) : error ? (
        <div className="w-full h-full flex items-center justify-center text-red-500 text-lg">
          {error}
        </div>
      ) : plot ? (
        <Plot
          data={plot.data}
          layout={getPlotLayout()}
          useResizeHandler={true}
          style={{ width: '100%', height: '100%' }}
          config={{ responsive: true }}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-gray-500 text-lg">
          Select parameters and click Generate Plot
        </div>
      )}
    </div>
  );
};


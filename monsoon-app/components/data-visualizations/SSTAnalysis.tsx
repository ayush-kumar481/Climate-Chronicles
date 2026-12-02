"use client"

import { useState } from "react"
import type { Figure } from "react-plotly.js"
import dynamic from "next/dynamic"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import LoadingSpinner from "@/components/loading-spinner"
import { apiUrl } from "@/lib/api"

const Plot = dynamic(() => import("react-plotly.js"), { ssr: false })

export const MapDisplay = () => {
  const [loading, setLoading] = useState(false);
  const [plot, setPlot] = useState<Figure | null>(null);
  const [error, setError] = useState("");
  const [startYear, setStartYear] = useState("2020");
  const [startMonth, setStartMonth] = useState("1");
  const [endYear, setEndYear] = useState("2020");
  const [endMonth, setEndMonth] = useState("12");

  const yearOptions = Array.from({ length: 2024 - 1980 + 1 }, (_, i) => 1980 + i);
  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);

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
          {loading ? "Generating Plot..." : "Generate SST Plot"}
        </Button>
      </div>

      <div className="h-[500px] w-full relative rounded-lg overflow-hidden">
        <PlotDisplay loading={loading} plot={plot} error={error} />
      </div>
    </div>
  );
};

const PlotDisplay = ({ loading, plot, error }: { loading: boolean; plot: Figure | null; error: string }) => {
  if (loading) {
    return (
      <LoadingSpinner
        text="Generating visualization..."
        subText="Processing climate data..."
      />
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center text-red-500 text-lg">
        {error}
      </div>
    );
  }

  if (!plot) {
    return (
      <div className="w-full h-full flex items-center justify-center text-gray-500 text-lg">
        Select parameters and click Generate Plot
      </div>
    );
  }

  return (
    <Plot
      data={plot.data}
      layout={{
        ...(plot.layout as Record<string, unknown>),
        autosize: true,
        margin: { l: 50, r: 50, t: 50, b: 50 },
        height: 500,
        width: null,
      }}
      useResizeHandler={true}
      style={{ width: '100%', height: '100%' }}
      config={{ responsive: true }}
    />
  );
};


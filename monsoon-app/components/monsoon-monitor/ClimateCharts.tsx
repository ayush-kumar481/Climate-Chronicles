"use client"

import { useState } from "react"
import type { Figure } from "react-plotly.js"
import dynamic from "next/dynamic"
import { Bar, BarChart, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { apiUrl } from "@/lib/api"
import { LoadingSpinner, PlotDisplay } from "./MapViews"

const Plot = dynamic(() => import("react-plotly.js"), { ssr: false })
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

export const ChartDisplay = ({ chartType, data, plotData, loading }: {
  chartType: "line" | "bar" | "pie";
  data: { month: string; value: number }[];
  plotData: Figure | null;
  loading: boolean;
}) => {
  if (loading) {
    return (
      <div className="relative h-[400px] w-full">
        <LoadingSpinner
          text="Generating chart..."
          subText="Processing weather data..."
        />
      </div>
    );
  }

  if (plotData) {
    return (
      <div id="trend-chart" className="aspect-[7/3] rounded-lg overflow-hidden relative">
        <Plot
          data={plotData.data}
          layout={{
            ...(plotData.layout as Record<string, unknown>),
            autosize: true,
            margin: { l: 50, r: 50, t: 50, b: 50 }
          }}
          useResizeHandler={true}
          style={{ width: '100%', height: '100%' }}
          config={{ responsive: true }}
        />
      </div>
    )
  }

  const ChartComponent = chartType === "line" ? LineChart : chartType === "bar" ? BarChart : PieChart;

  return (
    <ResponsiveContainer width="100%" height={400}>
      <ChartComponent data={data}>
        {chartType !== "pie" && (
          <>
            <XAxis dataKey={chartType === "bar" ? "name" : "month"} tick={{ fontSize: 14 }} />
            <YAxis tick={{ fontSize: 14 }} />
            <Tooltip
              contentStyle={{ fontSize: 14 }}
              formatter={(value) => [`${value}`, chartType === "line" ? "Value" : "Impact"]}
            />
            <Legend wrapperStyle={{ fontSize: 14 }} />
          </>
        )}
        {chartType === "line" && (
          <Line
            type="monotone"
            dataKey="value"
            stroke="#0284c7"
            strokeWidth={2}
            dot={{ fill: "#0284c7" }}
            activeDot={{ r: 8 }}
          />
        )}
        {chartType === "bar" && (
          <Bar
            dataKey="impact"
            fill="#0284c7"
            radius={[4, 4, 0, 0]}
          />
        )}
        {chartType === "pie" && (
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={150}
            fill="#0284c7"
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            labelLine={false}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
        )}
      </ChartComponent>
    </ResponsiveContainer>
  );
};

export const CompareDisplay = () => {
  // State for Rainfall
  const [rainfallYear, setRainfallYear] = useState("2020");
  const [rainfallMonth, setRainfallMonth] = useState("1");
  const [rainfallLoading, setRainfallLoading] = useState(false);
  const [rainfallPlot, setRainfallPlot] = useState<Figure | null>(null);
  const [rainfallError, setRainfallError] = useState("");

  // State for SST
  const [sstStartYear, setSSTStartYear] = useState("2020");
  const [sstStartMonth, setSSTStartMonth] = useState("1");
  const [sstEndYear, setSSTEndYear] = useState("2020");
  const [sstEndMonth, setSSTEndMonth] = useState("12");
  const [sstLoading, setSSTLoading] = useState(false);
  const [sstPlot, setSSTPlot] = useState<Figure | null>(null);
  const [sstError, setSSTError] = useState("");

  const yearOptions = Array.from({ length: 2024 - 1980 + 1 }, (_, i) => 1980 + i);
  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);

  const fetchRainfallPlot = async () => {
    setRainfallLoading(true);
    setRainfallError("");
    try {
      const response = await fetch(apiUrl("/plot_precip"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          year: parseInt(rainfallYear),
          month: parseInt(rainfallMonth)
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch rainfall data");
      }

      const data = await response.json();
      setRainfallPlot(data);
    } catch (err) {
      setRainfallError("Failed to fetch rainfall data. Please try again.");
      console.error("Error:", err);
    } finally {
      setRainfallLoading(false);
    }
  };

  const fetchSSTPlot = async () => {
    setSSTLoading(true);
    setSSTError("");
    try {
      const startYearMonth = `${sstStartYear}-${sstStartMonth.padStart(2, "0")}`;
      const endYearMonth = `${sstEndYear}-${sstEndMonth.padStart(2, "0")}`;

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
      setSSTPlot(JSON.parse(data.plot));
    } catch (err) {
      setSSTError("Failed to fetch SST data. Please try again.");
      console.error("Error:", err);
    } finally {
      setSSTLoading(false);
    }
  };


  return (
    <div className="flex flex-col space-y-12">
      {/* Rainfall Section */}
      <div className="w-full">
        <h3 className="text-xl font-semibold mb-4">Regional Rainfall</h3>
        <div className="mb-4 flex gap-4 justify-center">
          <Select value={rainfallYear} onValueChange={setRainfallYear}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select Year" />
            </SelectTrigger>
            <SelectContent className="max-h-[200px] overflow-y-auto">
              {yearOptions.map((y) => (
                <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={rainfallMonth} onValueChange={setRainfallMonth}>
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
            onClick={fetchRainfallPlot}
            disabled={rainfallLoading}
            className="w-[200px] bg-sky-600 text-white hover:bg-sky-700"
          >
            {rainfallLoading ? "Loading..." : "Generate Rainfall Plot"}
          </Button>
        </div>

        <div className="h-[600px] w-[800px] mx-auto">
          <PlotDisplay
            loading={rainfallLoading}
            plot={rainfallPlot}
            error={rainfallError}
            type="rainfall"
          />
        </div>
      </div>

      {/* SST Section */}
      <div className="w-full">
        <h3 className="text-xl font-semibold mb-4">Sea Surface Temperature</h3>
        <div className="mb-4 max-w-3xl mx-auto">
          <div className="flex justify-center gap-16 mb-2">
            <div>
              <p className="font-medium mb-2">Start Date</p>
              <div className="flex gap-2">
                <Select value={sstStartYear} onValueChange={setSSTStartYear}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="2020" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px] overflow-y-auto">
                    {yearOptions.map((y) => (
                      <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={sstStartMonth} onValueChange={setSSTStartMonth}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="January" />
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

            <div>
              <p className="font-medium mb-2">End Date</p>
              <div className="flex gap-2">
                <Select value={sstEndYear} onValueChange={setSSTEndYear}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="2020" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px] overflow-y-auto">
                    {yearOptions.map((y) => (
                      <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={sstEndMonth} onValueChange={setSSTEndMonth}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="December" />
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
          </div>

          <Button
            onClick={fetchSSTPlot}
            disabled={sstLoading}
            className="w-full bg-sky-600 text-white hover:bg-sky-700 mt-4"
          >
            {sstLoading ? "Loading..." : "Generate SST Plot"}
          </Button>
        </div>

        <div className="h-[500px] w-full">
          <PlotDisplay
            loading={sstLoading}
            plot={sstPlot}
            error={sstError}
            type="sst"
          />
        </div>
      </div>

    </div>
  );
};



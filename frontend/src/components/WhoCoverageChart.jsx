import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";

import { Bar } from "react-chartjs-2";
import "./WhoCoverageChart.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
);

const targetLinePlugin = {
  id: "whoTargetLine",
  afterDatasetsDraw(chart) {
    const { ctx, chartArea, scales } = chart;

    if (!chartArea || !scales.y) return;

    const y = scales.y.getPixelForValue(70);

    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 2;
    ctx.moveTo(chartArea.left, y);
    ctx.lineTo(chartArea.right, y);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = "#dc2626";
    ctx.font = "bold 11px Arial";
    ctx.fillText("70% TARGET", chartArea.right - 85, y - 8);
    ctx.restore();
  },
};

function WhoCoverageChart({ data = [] }) {
  const wards = Array.isArray(data) ? data : [];

  const coverageData = {
    labels: wards.map((ward) => ward.name),
    datasets: [
      {
        label: "Sterilization Coverage",
        data: wards.map((ward) => Number(ward.coveragePct ?? 0)),
        backgroundColor: "#3b82f6",
        borderRadius: 7,
        barThickness: 27,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        callbacks: {
          label: (context) => `${context.parsed.y}% coverage`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        ticks: {
          callback: (value) => `${value}%`,
        },
        grid: {
          color: "#f1f5f9",
        },
      },
      x: {
        grid: {
          display: false,
        },
      },
    },
  };

  return (
    <section className="coverage-panel">
      <div className="coverage-heading">
        <div>
          <p className="coverage-eyebrow">PUBLIC HEALTH MONITORING</p>
          <h2>WHO Sterilization Coverage</h2>
        </div>

        <span className="coverage-target">Target: 70%</span>
      </div>

      <p className="coverage-description">
        Ward-wise sterilization coverage compared with the reference target.
      </p>

      <div className="coverage-chart">
        <Bar
          data={coverageData}
          options={options}
          plugins={[targetLinePlugin]}
        />
      </div>

      <p className="coverage-note">
        Live ward coverage supplied by the dashboard API.
      </p>
    </section>
  );
}

export default WhoCoverageChart;
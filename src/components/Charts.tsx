import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDkk } from '../lib/format';
import type { SolutionCalculation } from '../types';

export function TcoChart({ solutions }: { solutions: SolutionCalculation[] }) {
  const data = [...solutions]
    .sort((a, b) => a.tcoDkk - b.tcoDkk)
    .slice(0, 6)
    .map((solution) => ({
      name: solution.charger.name.replace('Wallbox', '').replace(' Connector', ''),
      Udstyr: solution.charger.priceDkk,
      Installation: solution.installationCostDkk + solution.fuseCheck.loadManagementCostDkk,
      'El over 5 år': Math.round(solution.fiveYearEnergyCostDkk),
      TCO: Math.round(solution.tcoDkk),
    }));

  return (
    <div className="chart-wrap" aria-label="Søjlediagram over femårige totale omkostninger">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} interval={0} angle={-18} textAnchor="end" height={54} />
          <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} />
          <Tooltip formatter={(value) => formatDkk(Number(value))} contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' }} />
          <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
          <Bar dataKey="Udstyr" stackId="tco" fill="var(--chart-1)" radius={[0, 0, 4, 4]} />
          <Bar dataKey="Installation" stackId="tco" fill="var(--chart-2)" />
          <Bar dataKey="El over 5 år" stackId="tco" fill="var(--chart-3)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScoreRadar({ solution }: { solution: SolutionCalculation }) {
  const data = [
    { dimension: 'Pris', score: Math.round(solution.priceScore) },
    { dimension: 'Smarte funktioner', score: Math.round(solution.smartScore) },
    { dimension: 'Installation', score: Math.round(solution.installationScore) },
    { dimension: 'Fremtidssikring', score: Math.round(solution.futureProofScore) },
  ];

  return (
    <div className="chart-wrap radar-wrap" aria-label="Radar-chart for anbefalet løsning">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="var(--chart-grid)" />
          <PolarAngleAxis dataKey="dimension" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar name="Score" dataKey="score" stroke="var(--neon)" fill="var(--neon)" fillOpacity={0.28} />
          <Tooltip formatter={(value) => `${value}/100`} contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

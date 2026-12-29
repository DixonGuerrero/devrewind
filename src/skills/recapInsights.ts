import type { MonthlyTechPoint, RecapInsightsData, SkillItem } from './types';

export const PULSE_BRICK_ROWS = 8;

const MONTH_SHORT_ES = [
  'ENE',
  'FEB',
  'MAR',
  'ABR',
  'MAY',
  'JUN',
  'JUL',
  'AGO',
  'SEP',
  'OCT',
  'NOV',
  'DIC',
] as const;

const MONTH_LONG_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

export interface PodiumEntry {
  rank: 1 | 2 | 3;
  skill: SkillItem;
  pct: number;
  detail: string;
}

export interface MonthlyPulseItem {
  monthKey: string;
  shortLabel: string;
  longLabel: string;
  commits: number;
  filledBricks: number;
  isPeak: boolean;
  tech: SkillItem | null;
  tooltip: string;
}

export interface MonthlyPulseSummary {
  items: MonthlyPulseItem[];
  activeMonths: number;
  totalMonths: number;
  peakMonthLabel: string | null;
  peakCommits: number;
  hasActivity: boolean;
}

export type DayPeriodId = 'madrugada' | 'manana' | 'tarde' | 'noche';

export interface HourlyBarPoint {
  hour: number;
  hourLabel: string;
  commits: number;
  heightPct: number;
  isPeakHour: boolean;
  tooltip: string;
}

export interface DayPeriodSlot {
  id: DayPeriodId;
  name: string;
  rangeLabel: string;
  commits: number;
  pct: number;
  isLead: boolean;
  hours: HourlyBarPoint[];
}

export interface ScheduleSummary {
  profileLabel: string;
  peakHourLabel: string | null;
  peakHourCommits: number;
  totalTimedCommits: number;
  hasScheduleData: boolean;
  slots: DayPeriodSlot[];
}

export interface RecapShowcaseSummary {
  podium: PodiumEntry[];
  topSharePct: number;
  pulse: MonthlyPulseSummary;
  schedule: ScheduleSummary;
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function allocateHamilton(weights: readonly number[], total: number): number[] {
  const clean = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  const sum = clean.reduce((acc, w) => acc + w, 0);
  if (sum <= 0 || total <= 0) return clean.map(() => 0);

  const quotas = clean.map((w) => (w / sum) * total);
  const floors = quotas.map((q) => Math.floor(q));
  let rem = total - floors.reduce((acc, f) => acc + f, 0);

  const order = quotas
    .map((q, idx) => ({ idx, frac: q - floors[idx], w: clean[idx] }))
    .filter((x) => x.w > 0)
    .sort((a, b) => b.frac - a.frac || b.w - a.w || a.idx - b.idx);

  for (let i = 0; i < order.length && rem > 0; i++) {
    floors[order[i].idx]++;
    rem--;
  }
  return floors;
}

export function formatHour12(hour: number): string {
  const h = ((Math.trunc(hour) % 24) + 24) % 24;
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:00 ${suffix}`;
}

function parseMonthLabels(monthKey: string): {
  shortLabel: string;
  monthName: string;
  longLabel: string;
} {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) {
    return { shortLabel: monthKey.slice(0, 3).toUpperCase(), monthName: monthKey, longLabel: monthKey };
  }
  const year = match[1];
  const mIdx = Math.min(11, Math.max(0, Number.parseInt(match[2], 10) - 1));
  return {
    shortLabel: MONTH_SHORT_ES[mIdx],
    monthName: MONTH_LONG_ES[mIdx],
    longLabel: `${MONTH_LONG_ES[mIdx]} ${year}`,
  };
}

export function computeMonthlyPulse(
  series: readonly MonthlyTechPoint[],
  resolveTech: (techName: string) => SkillItem
): MonthlyPulseSummary {
  if (series.length === 0) {
    return {
      items: [],
      activeMonths: 0,
      totalMonths: 0,
      peakMonthLabel: null,
      peakCommits: 0,
      hasActivity: false,
    };
  }

  let peakCommits = 0;
  let peakIdx = -1;
  let activeMonths = 0;

  series.forEach((pt, idx) => {
    const c = Math.max(0, Math.trunc(pt.commits));
    if (c > 0) {
      activeMonths++;
      if (c >= peakCommits) {
        peakCommits = c;
        peakIdx = idx;
      }
    }
  });

  const items: MonthlyPulseItem[] = series.map((pt, idx) => {
    const commits = Math.max(0, Math.trunc(pt.commits));
    const { shortLabel, longLabel } = parseMonthLabels(pt.month);
    const isPeak = peakCommits > 0 && idx === peakIdx;
    const filledBricks =
      commits > 0 && peakCommits > 0
        ? Math.min(
            PULSE_BRICK_ROWS,
            Math.max(1, Math.round((commits / peakCommits) * PULSE_BRICK_ROWS))
          )
        : 0;
    const tech = commits > 0 && pt.topTech ? resolveTech(pt.topTech) : null;
    const commitWord = commits === 1 ? '1 commit' : `${commits} commits`;
    const tooltip =
      commits > 0
        ? `${longLabel} · ${commitWord}${tech ? ` · Dominó ${tech.name}` : ''}`
        : `${longLabel} · Sin commits`;

    return {
      monthKey: pt.month,
      shortLabel,
      longLabel,
      commits,
      filledBricks,
      isPeak,
      tech,
      tooltip,
    };
  });

  const peakMonthLabel =
    peakIdx >= 0 ? parseMonthLabels(series[peakIdx].month).monthName : null;

  return {
    items,
    activeMonths,
    totalMonths: series.length,
    peakMonthLabel,
    peakCommits,
    hasActivity: peakCommits > 0,
  };
}

const PERIOD_DEFS: readonly {
  id: DayPeriodId;
  name: string;
  rangeLabel: string;
  profileLabel: string;
  startHour: number;
}[] = [
  {
    id: 'madrugada',
    name: 'Madrugada',
    rangeLabel: '00–06h',
    profileLabel: 'Ritmo de madrugada',
    startHour: 0,
  },
  {
    id: 'manana',
    name: 'Mañana',
    rangeLabel: '06–12h',
    profileLabel: 'Ritmo matutino',
    startHour: 6,
  },
  {
    id: 'tarde',
    name: 'Tarde',
    rangeLabel: '12–18h',
    profileLabel: 'Ritmo de tarde',
    startHour: 12,
  },
  {
    id: 'noche',
    name: 'Noche',
    rangeLabel: '18–24h',
    profileLabel: 'Ritmo nocturno',
    startHour: 18,
  },
];

export function computeScheduleSummary(
  rawHourly?: readonly number[]
): ScheduleSummary {
  const hourly = Array.from({ length: 24 }, (_, h) =>
    Math.max(0, Math.trunc(rawHourly?.[h] ?? 0))
  );
  const totalTimedCommits = hourly.reduce((acc, c) => acc + c, 0);

  let peakHour = -1;
  let peakHourCommits = 0;
  hourly.forEach((c, h) => {
    if (c > peakHourCommits) {
      peakHourCommits = c;
      peakHour = h;
    }
  });

  const periodCounts = PERIOD_DEFS.map((def) => {
    let sum = 0;
    for (let h = def.startHour; h < def.startHour + 6; h++) {
      sum += hourly[h];
    }
    return sum;
  });

  const periodPcts = allocateHamilton(periodCounts, 100);

  let leadIdx = -1;
  let maxPeriodCommits = 0;
  periodCounts.forEach((c, idx) => {
    if (c > maxPeriodCommits) {
      maxPeriodCommits = c;
      leadIdx = idx;
    }
  });

  const slots: DayPeriodSlot[] = PERIOD_DEFS.map((def, idx) => {
    const hours: HourlyBarPoint[] = Array.from({ length: 6 }, (_, offset) => {
      const hour = def.startHour + offset;
      const commits = hourly[hour];
      const hourLabel = formatHour12(hour);
      const heightPct =
        commits > 0 && peakHourCommits > 0
          ? Math.max(20, Math.round((commits / peakHourCommits) * 100))
          : 0;
      const commitWord = commits === 1 ? '1 commit' : `${commits} commits`;
      return {
        hour,
        hourLabel,
        commits,
        heightPct,
        isPeakHour: peakHourCommits > 0 && hour === peakHour,
        tooltip: `${hourLabel} · ${commitWord}`,
      };
    });

    return {
      id: def.id,
      name: def.name,
      rangeLabel: def.rangeLabel,
      commits: periodCounts[idx],
      pct: periodPcts[idx],
      isLead: totalTimedCommits > 0 && idx === leadIdx,
      hours,
    };
  });

  return {
    profileLabel:
      leadIdx >= 0 ? PERIOD_DEFS[leadIdx].profileLabel : 'Sin horario registrado',
    peakHourLabel: peakHour >= 0 ? formatHour12(peakHour) : null,
    peakHourCommits,
    totalTimedCommits,
    hasScheduleData: totalTimedCommits > 0,
    slots,
  };
}

export function computeRecapShowcase(
  skills: readonly SkillItem[],
  insights: RecapInsightsData | undefined,
  resolveTech: (techName: string) => SkillItem
): RecapShowcaseSummary {
  const sorted = [...skills]
    .map((s) => ({ ...s, level: clampPct(s.level) }))
    .filter((s) => s.level > 0)
    .sort((a, b) => b.level - a.level);

  const podium: PodiumEntry[] = sorted.slice(0, 3).map((skill, idx) => ({
    rank: (idx + 1) as 1 | 2 | 3,
    skill,
    pct: skill.level,
    detail: skill.detail ?? 'Uso detectado en Git local',
  }));

  const topSharePct = Math.min(
    100,
    podium.reduce((acc, item) => acc + item.pct, 0)
  );

  return {
    podium,
    topSharePct,
    pulse: computeMonthlyPulse(insights?.monthlySeries ?? [], resolveTech),
    schedule: computeScheduleSummary(insights?.hourlyCommits),
  };
}

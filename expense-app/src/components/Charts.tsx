import { useMemo } from 'react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Theme, Tx } from '../types';
import { CATEGORIES, getCategory } from '../categories';
import { daysInMonth, formatMoney, todayISO } from '../utils';

interface Props {
  month: string;
  monthTxs: Tx[];
  theme: Theme;
  selected: string | null;
  onSelect: (categoryId: string) => void;
}

const PALETTE = {
  dark: { axis: '#7d838c', accent: '#c8f560', cursor: 'rgba(255,255,255,0.05)' },
  light: { axis: '#8a857a', accent: '#5b7f0a', cursor: 'rgba(0,0,0,0.04)' },
};

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: any[]; label?: string | number }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const title = item.payload?.name ?? `${label} число`;
  return (
    <div className="chart-tip">
      <div className="chart-tip-title">{title}</div>
      <div className="chart-tip-value">{formatMoney(Number(item.value))}</div>
    </div>
  );
}

export default function Charts({ month, monthTxs, theme, selected, onSelect }: Props) {
  const colors = PALETTE[theme];
  const expenses = useMemo(() => monthTxs.filter((t) => t.type === 'expense'), [monthTxs]);
  const total = expenses.reduce((s, t) => s + t.amount, 0);

  const byCategory = useMemo(() => {
    return CATEGORIES.map((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      value: expenses.filter((t) => t.category === c.id).reduce((s, t) => s + t.amount, 0),
    }))
      .filter((c) => c.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const selectedCat = selected ? getCategory(selected) : null;
  const barColor = selectedCat && selectedCat.types.includes('expense') ? selectedCat.color : colors.accent;

  const byDay = useMemo(() => {
    const days = Array.from({ length: daysInMonth(month) }, (_, i) => ({ day: i + 1, value: 0 }));
    for (const t of expenses) {
      if (selected && t.category !== selected) continue;
      days[Number(t.date.slice(8, 10)) - 1].value += t.amount;
    }
    return days;
  }, [expenses, month, selected]);

  const today = todayISO();
  const todayDay = today.startsWith(month) ? Number(today.slice(8, 10)) : null;
  const selectedValue = selected ? byCategory.find((c) => c.id === selected)?.value ?? 0 : null;

  return (
    <div className="charts">
      <section className="card chart-card" aria-label="Витрати за категоріями">
        <h2 className="card-title">Куди пішли гроші</h2>
        {byCategory.length === 0 ? (
          <p className="chart-empty">Витрат у цьому місяці немає</p>
        ) : (
          <div className="donut-wrap">
            <div className="donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byCategory}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="70%"
                    outerRadius="100%"
                    paddingAngle={2}
                    cornerRadius={4}
                    stroke="none"
                    isAnimationActive={false}
                    onClick={(_, index) => onSelect(byCategory[index].id)}
                  >
                    {byCategory.map((c) => (
                      <Cell
                        key={c.id}
                        fill={c.color}
                        opacity={selected && selected !== c.id ? 0.25 : 1}
                        style={{ cursor: 'pointer', outline: 'none' }}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <span>{selectedCat ? selectedCat.name : 'Усього'}</span>
                <b>{formatMoney(selectedValue ?? total)}</b>
              </div>
            </div>

            <ul className="legend">
              {byCategory.map((c) => {
                const Icon = getCategory(c.id).icon;
                return (
                  <li key={c.id}>
                    <button
                      className={`legend-item ${selected === c.id ? 'active' : ''} ${selected && selected !== c.id ? 'dim' : ''}`}
                      onClick={() => onSelect(c.id)}
                      aria-pressed={selected === c.id}
                    >
                      <span className="cat-dot" style={{ background: c.color }}>
                        <Icon size={13} />
                      </span>
                      <span className="legend-name">{c.name}</span>
                      <span className="legend-pct">{Math.round((c.value / total) * 100)}%</span>
                      <span className="legend-value">{formatMoney(c.value)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      <section className="card chart-card" aria-label="Витрати за днями">
        <h2 className="card-title">
          Витрати по днях
          {selectedCat && <span className="title-tag" style={{ color: selectedCat.color }}>· {selectedCat.name}</span>}
        </h2>
        <div className="bars">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byDay} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
                minTickGap={10}
                tick={{ fill: colors.axis, fontSize: 11 }}
              />
              <YAxis
                width={44}
                tickLine={false}
                axisLine={false}
                tick={{ fill: colors.axis, fontSize: 11 }}
                tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v))}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: colors.cursor, radius: 6 }} />
              <Bar dataKey="value" radius={[5, 5, 2, 2]} maxBarSize={22} isAnimationActive={false}>
                {byDay.map((d) => (
                  <Cell
                    key={d.day}
                    fill={barColor}
                    opacity={todayDay && d.day > todayDay ? 0.2 : d.day === todayDay ? 1 : 0.85}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}

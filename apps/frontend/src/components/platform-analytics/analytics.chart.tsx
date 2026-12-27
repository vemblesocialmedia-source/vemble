'use client';

import { FC, useEffect, useMemo, useRef, useState } from 'react';
import DrawChart from 'chart.js/auto';
import dayjs from 'dayjs';
import useCookie from 'react-use-cookie';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  AnalyticsMetric,
  formatMetric,
} from '@gitroom/frontend/components/platform-analytics/analytics.metric';

// The one large chart of the analytics page: the selected metric day by day,
// with its axes, its average and its peak
export const AnalyticsChart: FC<{
  metric: AnalyticsMetric;
  className?: string;
}> = ({ metric, className }) => {
  const t = useT();
  const [mode] = useCookie('mode', 'dark');
  const [domDark, setDomDark] = useState(mode === 'dark');
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const syncTheme = () => {
      const hasDark =
        document.body.classList.contains('dark') ||
        document.documentElement.classList.contains('dark');
      const hasLight =
        document.body.classList.contains('light') ||
        document.documentElement.classList.contains('light');
      if (hasDark) setDomDark(true);
      else if (hasLight) setDomDark(false);
      else setDomDark(mode === 'dark');
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['class'],
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, [mode]);

  const points = useMemo(
    () =>
      (metric.data || []).map((point) => ({
        date: point.date,
        value: Number(point.total) || 0,
      })),
    [metric]
  );

  const average = useMemo(
    () =>
      points.length
        ? points.reduce((all, point) => all + point.value, 0) / points.length
        : 0,
    [points]
  );

  const peak = useMemo(
    () =>
      points.reduce(
        (best, point) => (!best || point.value > best.value ? point : best),
        undefined as undefined | { date: string; value: number }
      ),
    [points]
  );

  useEffect(() => {
    if (!ref.current) {
      return;
    }

    const dark = domDark;
    const accent = dark ? '#c5ee5c' : '#4d7c0f';
    const fillTop = dark
      ? 'rgba(197, 238, 92, 0.24)'
      : 'rgba(77, 124, 15, 0.16)';
    const fillBottom = dark
      ? 'rgba(197, 238, 92, 0)'
      : 'rgba(77, 124, 15, 0)';
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const text = dark ? '#9c9990' : '#6f6c64';
    const grid = dark ? '#2a2926' : '#e5e2da';

    const chart = new DrawChart(ref.current, {
      type: 'line',
      data: {
        labels: points.map((point) => point.date),
        datasets: [
          {
            label: metric.label,
            data: points.map((point) => point.value),
            borderColor: accent,
            borderWidth: 2.5,
            // the fill fades over the chart area, known once the chart is laid out
            backgroundColor(context) {
              const { ctx, chartArea } = context.chart;
              if (!chartArea) {
                return 'transparent';
              }
              const gradient = ctx.createLinearGradient(
                0,
                chartArea.top,
                0,
                chartArea.bottom
              );
              gradient.addColorStop(0, fillTop);
              gradient.addColorStop(1, fillBottom);
              return gradient;
            },
            fill: true,
            tension: 0.3,
            pointRadius: 0,
            pointHitRadius: 28,
            pointHoverRadius: 6,
            pointHoverBackgroundColor: accent,
            pointHoverBorderColor: dark ? '#161514' : '#fdfdfd',
            pointHoverBorderWidth: 2,
          },
          {
            label: t('analytics_average', 'Average'),
            data: points.map(() => average),
            borderColor: text,
            borderWidth: 1,
            borderDash: [4, 4],
            pointRadius: 0,
            pointHoverRadius: 0,
            fill: false,
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        responsive: true,
        animation: reducedMotion
          ? false
          : { duration: 420, easing: 'easeOutQuart' },
        interaction: {
          mode: 'index',
          intersect: false,
          axis: 'x',
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: text,
              maxTicksLimit: 7,
              maxRotation: 0,
              callback(value) {
                return dayjs(points[Number(value)]?.date).format('MMM D');
              },
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: grid },
            border: { display: false },
            ticks: {
              color: text,
              maxTicksLimit: 5,
              callback(value) {
                return formatMetric(Number(value), metric);
              },
            },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: dark ? '#1d1c1a' : '#fdfdfd',
            titleColor: dark ? '#f5f4f0' : '#161514',
            bodyColor: dark ? '#b8b5ad' : '#57554f',
            borderColor: grid,
            borderWidth: 1,
            padding: 12,
            cornerRadius: 12,
            displayColors: false,
            callbacks: {
              title(items) {
                return dayjs(points[items[0]?.dataIndex]?.date).format(
                  'ddd, MMM D, YYYY'
                );
              },
              label(item) {
                return `${item.dataset.label}: ${formatMetric(
                  Number(item.raw),
                  metric,
                  false
                )}`;
              },
            },
          },
        },
      },
    });

    return () => chart.destroy();
  }, [points, average, metric, domDark]);

  return (
    <div className="flex flex-col gap-[12px]">
      <div className="flex items-center justify-between gap-[12px] text-[13px]">
        <div className="font-[600] text-[15px]">{metric.label}</div>
        {peak && (
          <div className="text-textItemBlur">
            {t('analytics_peak', 'Peak {{value}} on {{date}}', {
              value: formatMetric(peak.value, metric),
              date: dayjs(peak.date).format('MMM D'),
            })}
          </div>
        )}
      </div>
      <div className={className || 'h-[320px] mobile:h-[220px] touch-pan-y'}>
        <canvas ref={ref} />
      </div>
    </div>
  );
};

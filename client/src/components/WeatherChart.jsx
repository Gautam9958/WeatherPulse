import ReactECharts from 'echarts-for-react';
import { useMemo } from 'react';
import { metricInfo, formatDate } from '../utils/format';

const palettes = {
  light: {
    text: '#68615d', muted: '#8b817b', grid: '#e7dfd9', axis: '#cfc4bc',
    tooltip: '#fffdfb', tooltipBorder: '#d9cec6', tooltipText: '#292522',
    zoomBg: '#f0e9e3', zoomFill: 'rgba(125, 35, 66, .12)', handle: '#7d2342'
  },
  dark: {
    text: '#d6cbc6', muted: '#a99d97', grid: '#39312f', axis: '#554844',
    tooltip: '#211c1b', tooltipBorder: '#554844', tooltipText: '#f4ece7',
    zoomBg: '#302725', zoomFill: 'rgba(201, 126, 149, .18)', handle: '#c97e95'
  }
};

export default function WeatherChart({ rows, metrics, resolution, theme = 'light' }) {
  const palette = palettes[theme];
  const option = useMemo(() => {
    const series = metrics.map(metric => ({
      name: metricInfo[metric].label,
      type: 'line',
      smooth: 0.28,
      showSymbol: false,
      sampling: 'lttb',
      connectNulls: false,
      lineStyle: { width: 2, color: metricInfo[metric].color },
      itemStyle: { color: metricInfo[metric].color },
      areaStyle: { opacity: metric === metrics[0] ? 0.07 : 0 },
      emphasis: { focus: 'series' },
      data: rows.map(row => row[metric])
    }));

    return {
      animation: rows.length < 1500,
      color: metrics.map(metric => metricInfo[metric].color),
      grid: { left: 12, right: 18, top: 32, bottom: 68, containLabel: true },
      legend: {
        show: true, top: 0, right: 0,
        textStyle: { color: palette.text, fontSize: 11 },
        itemWidth: 14, itemHeight: 3
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: palette.tooltip,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.tooltipText },
        axisPointer: { type: 'line', lineStyle: { color: palette.muted, type: 'dashed' } },
        formatter: params => {
          const row = rows[params[0]?.dataIndex];
          if (!row) return '';
          return `<div style="font-size:11px;color:${palette.muted};margin-bottom:8px">${formatDate(row.time, resolution)}</div>` +
            params.map(point => `<div style="display:flex;gap:9px;align-items:center;margin:4px 0"><span style="width:7px;height:7px;border-radius:50%;background:${point.color}"></span><span>${point.seriesName}</span><b style="margin-left:auto">${point.value ?? '—'} ${metricInfo[metrics[point.seriesIndex]].unit}</b></div>`).join('');
        }
      },
      xAxis: {
        type: 'category', boundaryGap: false, data: rows.map(row => row.time),
        axisLine: { lineStyle: { color: palette.axis } },
        axisTick: { show: false },
        axisLabel: { color: palette.muted, fontSize: 10, hideOverlap: true, formatter: value => formatDate(value, resolution) }
      },
      yAxis: {
        type: 'value', scale: true, splitNumber: 4,
        splitLine: { lineStyle: { color: palette.grid, type: 'dashed' } },
        axisLabel: { color: palette.muted, fontSize: 10 },
        axisLine: { show: false }
      },
      dataZoom: [
        { type: 'inside', throttle: 80 },
        {
          type: 'slider', height: 18, bottom: 8,
          borderColor: palette.axis, backgroundColor: palette.zoomBg,
          fillerColor: palette.zoomFill, handleStyle: { color: palette.handle },
          textStyle: { color: palette.muted, fontSize: 10 },
          dataBackground: { lineStyle: { color: palette.axis }, areaStyle: { color: palette.grid } }
        }
      ],
      series
    };
  }, [rows, metrics, resolution, palette]);

  return (
    <ReactECharts
      option={option}
      notMerge
      lazyUpdate
      style={{ height: 360, width: '100%' }}
      opts={{ renderer: 'canvas' }}
    />
  );
}

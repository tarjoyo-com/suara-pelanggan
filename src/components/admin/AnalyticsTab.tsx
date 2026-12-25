import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Database,
  Download,
  Loader2,
  Printer,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { exportResponsesToCSV } from '../../lib/surveyService';
import { SurveyResponse } from '../../types/survey';

interface AnalyticsTabProps {
  responses: SurveyResponse[];
  loading: boolean;
  onLoadSample: () => Promise<void>;
  seedingSample: boolean;
}

type RangeFilter = 'all' | '30d' | '7d';
type MetricFocus = 'satisfactionScore' | 'comfortScore' | 'priceScore' | 'qualityScore';

const METRIC_LABELS: Record<MetricFocus, string> = {
  satisfactionScore: 'Kepuasan',
  comfortScore: 'Kenyamanan',
  priceScore: 'Harga',
  qualityScore: 'Kualitas',
};

const BAR_COLORS = ['#1D4ED8', '#0F172A', '#334155', '#475569', '#64748B'];

function avgOf(items: SurveyResponse[], key: MetricFocus): number {
  const valid = items.map((r) => r[key]).filter((v) => v >= 1 && v <= 5);
  if (valid.length === 0) return 0;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

function scoreColor(val: number): string {
  if (val >= 4) return '#059669';
  if (val >= 3) return '#D97706';
  return '#DC2626';
}

export function AnalyticsTab({
  responses,
  loading,
  onLoadSample,
  seedingSample,
}: AnalyticsTabProps) {
  const [range, setRange] = useState<RangeFilter>('all');
  const [metricFocus, setMetricFocus] = useState<MetricFocus>('satisfactionScore');

  const filtered = useMemo(() => {
    if (range === 'all') return responses;
    const now = Date.now();
    const days = range === '7d' ? 7 : 30;
    const cutoff = now - days * 24 * 60 * 60 * 1000;
    return responses.filter((r) => (r.submittedAt ? r.submittedAt.getTime() >= cutoff : true));
  }, [range, responses]);

  const stats = useMemo(() => {
    const total = filtered.length;
    const sampleCount = filtered.filter((r) => r.isSample).length;
    const satisfaction = avgOf(filtered, 'satisfactionScore');
    const comfort = avgOf(filtered, 'comfortScore');
    const price = avgOf(filtered, 'priceScore');
    const quality = avgOf(filtered, 'qualityScore');

    const satValid = filtered.filter((r) => r.satisfactionScore >= 1);
    const happyCount = satValid.filter((r) => r.satisfactionScore >= 4).length;
    const happyPct = satValid.length > 0 ? Math.round((happyCount / satValid.length) * 100) : 0;

    const qualityPriceVals = [quality, price].filter((v) => v > 0);
    const qualityPriceAvg =
      qualityPriceVals.length > 0
        ? qualityPriceVals.reduce((a, b) => a + b, 0) / qualityPriceVals.length
        : 0;

    const aspectData = [
      { name: 'Kepuasan', score: Number(satisfaction.toFixed(2)) },
      { name: 'Kenyamanan', score: Number(comfort.toFixed(2)) },
      { name: 'Harga', score: Number(price.toFixed(2)) },
      { name: 'Kualitas', score: Number(quality.toFixed(2)) },
    ];

    const rankedAspects = [...aspectData].filter((a) => a.score > 0).sort((a, b) => b.score - a.score);
    const strongest = rankedAspects[0] ?? null;
    const weakest = rankedAspects.length > 1 ? rankedAspects[rankedAspects.length - 1] : null;

    // Source breakdown
    const sourceMap = new Map<string, number>();
    filtered.forEach((r) => {
      const k = r.sourceChoice.trim() || 'Tidak diisi';
      sourceMap.set(k, (sourceMap.get(k) ?? 0) + 1);
    });
    const sourceData = Array.from(sourceMap.entries())
      .map(([name, count]) => ({
        name,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // Reason breakdown
    const reasonMap = new Map<string, number>();
    filtered.forEach((r) => {
      r.reasonChoices.forEach((reason) => {
        const k = reason.trim();
        if (k) reasonMap.set(k, (reasonMap.get(k) ?? 0) + 1);
      });
    });
    const reasonData = Array.from(reasonMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    // Rating distribution for focused metric
    const distCounts = [1, 2, 3, 4, 5].map((star) => ({
      label: `Skor ${star}`,
      star,
      count: filtered.filter((r) => r[metricFocus] === star).length,
    }));

    // Daily trend
    const dayMap = new Map<string, { label: string; count: number; sortKey: number }>();
    filtered.forEach((r) => {
      const d = r.submittedAt ?? new Date();
      const sortKey = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const label = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      const prev = dayMap.get(String(sortKey));
      if (prev) {
        prev.count += 1;
      } else {
        dayMap.set(String(sortKey), { label, count: 1, sortKey });
      }
    });
    const trendData = Array.from(dayMap.values()).sort((a, b) => a.sortKey - b.sortKey);

    return {
      total,
      sampleCount,
      satisfaction,
      comfort,
      price,
      quality,
      qualityPriceAvg,
      happyPct,
      aspectData,
      strongest,
      weakest,
      sourceData,
      reasonData,
      distCounts,
      trendData,
      topSource: sourceData[0] ?? null,
    };
  }, [filtered, metricFocus]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-[#E2E8F0] rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="h-80 bg-white border border-[#E2E8F0] rounded-xl animate-pulse" />
          <div className="h-80 bg-white border border-[#E2E8F0] rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Semua Waktu' },
              { id: '30d', label: '30 Hari' },
              { id: '7d', label: '7 Hari' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                range === item.id
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {responses.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => exportResponsesToCSV(filtered)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Ekspor CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak Laporan
              </button>
            </>
          )}
        </div>
      </div>

      {/* Print-only header */}
      <div className="hidden print-only border-b border-[#E2E8F0] pb-4 mb-4">
        <h2 className="font-display text-2xl font-bold text-[#0F172A]">
          Laporan Analitik Survei — Turja Computer
        </h2>
        <p className="text-sm text-[#475569]">
          Dicetak pada {new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })} · Total{' '}
          {stats.total} responden
        </p>
      </div>

      {/* Empty State */}
      {responses.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 sm:p-14 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mx-auto mb-4">
            <Database className="w-6 h-6" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#0F172A] mb-2">
            Belum ada data survei masuk
          </h3>
          <p className="text-sm text-[#475569] max-w-md mx-auto mb-6 leading-relaxed">
            Bagikan halaman survei kepada pelanggan Turja Computer. Setelah pelanggan mengirim
            penilaian, grafik dan laporan analitik akan muncul otomatis di sini.
          </p>
          <button
            type="button"
            onClick={() => void onLoadSample()}
            disabled={seedingSample}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {seedingSample && <Loader2 className="w-4 h-4 animate-spin" />}
            Muat 8 Data Contoh untuk Pratinjau
          </button>
        </div>
      ) : (
        <>
          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print-break-inside-avoid">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <p className="text-xs font-medium text-[#64748B] mb-2">Total Responden</p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F172A] tabular-nums">
                {stats.total}
              </p>
              <p className="text-xs text-[#64748B] mt-1.5 tabular-nums">
                {stats.sampleCount > 0
                  ? `${stats.total - stats.sampleCount} asli · ${stats.sampleCount} contoh`
                  : 'Semua kiriman pelanggan'}
              </p>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <p className="text-xs font-medium text-[#64748B] mb-2">Kepuasan Pelanggan</p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F172A] tabular-nums">
                {stats.satisfaction.toFixed(2)}
                <span className="text-sm font-normal text-[#94A3B8]"> / 5</span>
              </p>
              <p className="text-xs text-[#059669] font-medium mt-1.5 tabular-nums">
                {stats.happyPct}% menilai puas (skor 4–5)
              </p>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <p className="text-xs font-medium text-[#64748B] mb-2">Kenyamanan Toko</p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F172A] tabular-nums">
                {stats.comfort.toFixed(2)}
                <span className="text-sm font-normal text-[#94A3B8]"> / 5</span>
              </p>
              <p className="text-xs text-[#64748B] mt-1.5">
                Suasana &amp; keramahan staf
              </p>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <p className="text-xs font-medium text-[#64748B] mb-2">Kualitas &amp; Harga</p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F172A] tabular-nums">
                {stats.qualityPriceAvg.toFixed(2)}
                <span className="text-sm font-normal text-[#94A3B8]"> / 5</span>
              </p>
              <p className="text-xs text-[#64748B] mt-1.5 tabular-nums">
                Kualitas {stats.quality.toFixed(1)} · Harga {stats.price.toFixed(1)}
              </p>
            </div>
          </div>

          {/* Owner Statistical Summary Row */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 print-break-inside-avoid">
            <h3 className="font-display text-sm font-bold text-[#0F172A] mb-4">
              Ringkasan untuk Pemilik Toko
            </h3>
            <div className="grid md:grid-cols-3 gap-5 divide-y md:divide-y-0 md:divide-x divide-[#F1F5F9]">
              <div className="pt-3 md:pt-0 first:pt-0">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#059669] mb-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Aspek Tertinggi
                </div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {stats.strongest
                    ? `${stats.strongest.name} (${stats.strongest.score.toFixed(2)} / 5)`
                    : 'Belum cukup data'}
                </p>
                <p className="text-xs text-[#64748B] mt-1">
                  Kekuatan utama pengalaman berbelanja saat ini.
                </p>
              </div>

              <div className="pt-4 md:pt-0 md:pl-5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#D97706] mb-1">
                  <TrendingDown className="w-3.5 h-3.5" />
                  Prioritas Evaluasi
                </div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {stats.weakest
                    ? `${stats.weakest.name} (${stats.weakest.score.toFixed(2)} / 5)`
                    : 'Semua aspek seragam'}
                </p>
                <p className="text-xs text-[#64748B] mt-1">
                  Aspek dengan rata-rata skor paling rendah untuk ditingkatkan.
                </p>
              </div>

              <div className="pt-4 md:pt-0 md:pl-5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] mb-1">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  Sumber Pelanggan Terbesar
                </div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {stats.topSource
                    ? `${stats.topSource.name} (${stats.topSource.pct}%)`
                    : 'Belum ada data'}
                </p>
                <p className="text-xs text-[#64748B] mt-1">
                  Kanal paling sering membawa pelanggan datang ke toko.
                </p>
              </div>
            </div>
          </div>

          {/* Charts Row 1 */}
          <div className="grid lg:grid-cols-2 gap-6 print-break-inside-avoid">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6">
              <div className="mb-5">
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Skor Rata-rata per Aspek
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">Skala penilaian 1 hingga 5</p>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.aspectData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#475569', fontSize: 12 }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 5]}
                      ticks={[0, 1, 2, 3, 4, 5]}
                      tick={{ fill: '#64748B', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F8FAFC' }}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [`${Number(value).toFixed(2)} / 5`, 'Rata-rata']}
                    />
                    <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={52}>
                      {stats.aspectData.map((entry) => (
                        <Cell key={entry.name} fill={scoreColor(entry.score)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    Distribusi Nilai ({METRIC_LABELS[metricFocus]})
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">Jumlah responden per skor bintang</p>
                </div>
                <select
                  value={metricFocus}
                  onChange={(e) => setMetricFocus(e.target.value as MetricFocus)}
                  className="text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 cursor-pointer no-print"
                  aria-label="Pilih aspek penilaian"
                >
                  <option value="satisfactionScore">Kepuasan</option>
                  <option value="comfortScore">Kenyamanan</option>
                  <option value="priceScore">Harga</option>
                  <option value="qualityScore">Kualitas</option>
                </select>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.distCounts} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#475569', fontSize: 12 }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#64748B', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F8FAFC' }}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [`${value} responden`, 'Jumlah']}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={52} fill="#1D4ED8">
                      {stats.distCounts.map((entry) => (
                        <Cell
                          key={entry.star}
                          fill={entry.star >= 4 ? '#1D4ED8' : entry.star === 3 ? '#64748B' : '#DC2626'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts Row 2: Source & Reason */}
          <div className="grid lg:grid-cols-2 gap-6 print-break-inside-avoid">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6">
              <div className="mb-5">
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Mengetahui Turja Computer dari Mana
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">Proporsi kanal pengenalan toko</p>
              </div>
              <div className="space-y-3.5">
                {stats.sourceData.map((item, idx) => {
                  const pct = stats.total > 0 ? Math.round((item.count / stats.total) * 100) : 0;
                  return (
                    <div key={item.name}>
                      <div className="flex items-center justify-between gap-3 text-sm mb-1.5">
                        <span className="text-[#0F172A] font-medium truncate">{item.name}</span>
                        <span className="font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6">
              <div className="mb-5">
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Alasan Pelanggan Datang
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Pelanggan dapat memilih lebih dari satu alasan
                </p>
              </div>
              <div className="space-y-3.5">
                {stats.reasonData.length === 0 ? (
                  <p className="text-sm text-[#64748B]">Belum ada data alasan kunjungan.</p>
                ) : (
                  stats.reasonData.map((item, idx) => {
                    const maxCount = stats.reasonData[0]?.count || 1;
                    const barPct = Math.round((item.count / maxCount) * 100);
                    return (
                      <div key={item.name}>
                        <div className="flex items-center justify-between gap-3 text-sm mb-1.5">
                          <span className="text-[#0F172A] font-medium truncate">{item.name}</span>
                          <span className="font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                            {item.count} kali dipilih
                          </span>
                        </div>
                        <div className="h-2 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${barPct}%`,
                              backgroundColor: idx === 0 ? '#0F172A' : '#475569',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Trend Chart */}
          {stats.trendData.length > 0 && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 print-break-inside-avoid">
              <div className="mb-5">
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Tren Jumlah Responden
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">Berdasarkan tanggal pengisian survei</p>
              </div>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.trendData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="turjaTrend" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#475569', fontSize: 12 }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#64748B', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [`${value} responden`, 'Masuk']}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="#1D4ED8"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#turjaTrend)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MessageCircle,
  Search,
  Trash2,
} from 'lucide-react';
import { exportResponsesToCSV } from '../../lib/surveyService';
import { SurveyQuestion, SurveyResponse } from '../../types/survey';

interface ResponsesTabProps {
  responses: SurveyResponse[];
  questions: SurveyQuestion[];
  loading: boolean;
  onDelete: (id: string) => Promise<void>;
}

type SentimentFilter = 'all' | 'high' | 'mid' | 'low';
type SortMode = 'newest' | 'oldest' | 'highest' | 'lowest';

function toWaLink(
  raw: string,
  customerName?: string,
  satisfactionScore?: number,
): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 9) return null;
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const greetingName = customerName?.trim() ? `Kak ${customerName.trim()}` : 'Kak';
  const message =
    satisfactionScore && satisfactionScore > 0 && satisfactionScore <= 2
      ? `Halo ${greetingName}, terima kasih sudah memberikan masukan di Turja Computer. Kami mohon maaf jika pengalaman berbelanja Anda kurang memuaskan. Boleh ceritakan detail kendalanya agar kami bisa bantu perbaiki?`
      : `Halo ${greetingName}, terima kasih banyak telah berbelanja dan mengisi survei kepuasan di Turja Computer. Semoga produknya bermanfaat dan kami tunggu kunjungan berikutnya!`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function ResponsesTab({
  responses,
  questions,
  loading,
  onDelete,
}: ResponsesTabProps) {
  const [search, setSearch] = useState('');
  const [sentiment, setSentiment] = useState<SentimentFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = responses.filter((r) => {
      if (sentiment === 'high' && r.satisfactionScore < 4) return false;
      if (sentiment === 'mid' && r.satisfactionScore !== 3) return false;
      if (sentiment === 'low' && (r.satisfactionScore === 0 || r.satisfactionScore > 2)) return false;
      if (!q) return true;
      const haystack = [
        r.customerName,
        r.whatsappNumber,
        r.suggestionText,
        r.sourceChoice,
        r.reasonChoices.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    list.sort((a, b) => {
      if (sortMode === 'newest') {
        return (b.submittedAt?.getTime() ?? 0) - (a.submittedAt?.getTime() ?? 0);
      }
      if (sortMode === 'oldest') {
        return (a.submittedAt?.getTime() ?? 0) - (b.submittedAt?.getTime() ?? 0);
      }
      if (sortMode === 'highest') {
        return b.satisfactionScore - a.satisfactionScore;
      }
      return a.satisfactionScore - b.satisfactionScore;
    });

    return list;
  }, [responses, search, sentiment, sortMode]);

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
      if (expandedId === id) setExpandedId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyPhone = async (id: string, phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-12 bg-[#F1F5F9] rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, WA, saran, atau alasan..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg self-start">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'high', label: 'Puas (4–5)' },
                { id: 'mid', label: 'Cukup (3)' },
                { id: 'low', label: 'Kurang (1–2)' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSentiment(item.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  sentiment === item.id
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 cursor-pointer"
            aria-label="Urutkan jawaban"
          >
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
            <option value="highest">Skor Tertinggi</option>
            <option value="lowest">Skor Terendah</option>
          </select>

          {filtered.length > 0 && (
            <button
              type="button"
              onClick={() => exportResponsesToCSV(filtered)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          )}
        </div>
      </div>

      {/* Results Count */}
      <p className="text-xs text-[#64748B] tabular-nums">
        Menampilkan {filtered.length} dari {responses.length} jawaban tersimpan
      </p>

      {/* Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#64748B]">
            Tidak ada jawaban survei yang cocok dengan filter saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <th className="py-3 px-4 whitespace-nowrap">Pelanggan</th>
                  <th className="py-3 px-3 whitespace-nowrap">WhatsApp</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Puas</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Nyaman</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Harga</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Kualitas</th>
                  <th className="py-3 px-4">Saran / Masukan</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filtered.map((resp) => {
                  const isOpen = expandedId === resp.id;
                  const waLink = toWaLink(
                    resp.whatsappNumber,
                    resp.customerName,
                    resp.satisfactionScore,
                  );
                  const customQuestions = questions.filter(
                    (q) =>
                      ![
                        'satisfaction',
                        'comfort',
                        'source',
                        'reason',
                        'price',
                        'quality',
                        'suggestion',
                      ].includes(q.metricKey || '') && resp.answersMap[q.id] !== undefined,
                  );

                  return (
                    <React.Fragment key={resp.id}>
                      <tr className="hover:bg-[#F8FAFC]/80 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="text-xs font-semibold text-[#0F172A]">
                            {resp.customerName || 'Anonim'}
                            {resp.isSample && (
                              <span className="font-normal text-[#94A3B8]"> · contoh</span>
                            )}
                          </p>
                          <p className="text-[11px] text-[#64748B] tabular-nums">
                            {resp.submittedAt
                              ? resp.submittedAt.toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : 'Baru saja'}
                          </p>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {resp.whatsappNumber ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span className="font-mono text-xs text-[#334155] tabular-nums">
                                {resp.whatsappNumber}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopyPhone(resp.id, resp.whatsappNumber)}
                                className="p-1 text-[#94A3B8] hover:text-[#1D4ED8] rounded cursor-pointer"
                                title="Salin nomor WhatsApp"
                                aria-label="Salin nomor WhatsApp"
                              >
                                {copiedId === resp.id ? (
                                  <Check className="w-3 h-3 text-[#059669]" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-[#94A3B8]">-</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
                          {resp.satisfactionScore || '-'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#475569]">
                          {resp.comfortScore || '-'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#475569]">
                          {resp.priceScore || '-'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#475569]">
                          {resp.qualityScore || '-'}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#0F172A] max-w-[220px] truncate">
                          {resp.suggestionText || (
                            <span className="text-[#94A3B8]">Tidak ada saran</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {waLink && !resp.isSample && (
                              <a
                                href={waLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#059669] hover:bg-[#ECFDF5] rounded-md transition-colors whitespace-nowrap"
                                title="Tindak lanjut cepat via WhatsApp"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                WA
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setExpandedId(isOpen ? null : resp.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#1D4ED8] hover:bg-[#EFF6FF] rounded-md transition-colors cursor-pointer"
                            >
                              Detail
                              {isOpen ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {confirmDeleteId === resp.id ? (
                              <button
                                type="button"
                                onClick={() => void handleConfirmDelete(resp.id)}
                                disabled={deletingId === resp.id}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-md cursor-pointer"
                              >
                                {deletingId === resp.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  'Yakin?'
                                )}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(resp.id)}
                                className="p-1.5 text-[#94A3B8] hover:text-[#DC2626] rounded-md transition-colors cursor-pointer"
                                aria-label="Hapus jawaban"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="bg-[#F8FAFC]">
                          <td colSpan={8} className="px-5 py-4">
                            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                              <div>
                                <p className="font-semibold text-[#475569] mb-1">
                                  Kontak Pelanggan
                                </p>
                                <p className="text-[#0F172A] font-medium">
                                  {resp.customerName || '-'}
                                </p>
                                {resp.whatsappNumber && (
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="font-mono text-[#334155]">
                                      {resp.whatsappNumber}
                                    </span>
                                    {waLink && !resp.isSample && (
                                      <a
                                        href={waLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[#059669] hover:underline font-medium"
                                      >
                                        Chat WA
                                        <ExternalLink className="w-3 h-3" />
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-[#475569] mb-1">
                                  Sumber Informasi
                                </p>
                                <p className="text-[#0F172A]">{resp.sourceChoice || '-'}</p>
                              </div>
                              <div>
                                <p className="font-semibold text-[#475569] mb-1">
                                  Alasan Kunjungan
                                </p>
                                <p className="text-[#0F172A] leading-relaxed">
                                  {resp.reasonChoices.length > 0
                                    ? resp.reasonChoices.join(' · ')
                                    : '-'}
                                </p>
                              </div>
                              <div className="sm:col-span-2 lg:col-span-3">
                                <p className="font-semibold text-[#475569] mb-1">
                                  Saran Lengkap Pelanggan
                                </p>
                                <p className="text-[#0F172A] leading-relaxed whitespace-pre-wrap">
                                  {resp.suggestionText || 'Tidak ada saran yang ditulis.'}
                                </p>
                              </div>
                              {customQuestions.map((cq) => {
                                const val = resp.answersMap[cq.id];
                                const text = Array.isArray(val) ? val.join(' · ') : String(val);
                                return (
                                  <div key={cq.id}>
                                    <p className="font-semibold text-[#475569] mb-1">
                                      {cq.title}
                                    </p>
                                    <p className="text-[#0F172A]">{text || '-'}</p>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

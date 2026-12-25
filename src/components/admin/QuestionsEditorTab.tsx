import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { STORE_GALLERY_IMAGES } from '../../data/defaultSurvey';
import { uploadImageToStorage } from '../../lib/surveyService';
import {
  FIELD_LIMITS,
  QuestionType,
  StoreSetting,
  SurveyQuestion,
} from '../../types/survey';
import { ResilientImage } from '../ResilientImage';

interface QuestionsEditorTabProps {
  questions: SurveyQuestion[];
  isSeeded: boolean;
  setting: StoreSetting;
  loading: boolean;
  onSeedDefaults: () => Promise<void>;
  onSaveQuestion: (
    q: Omit<SurveyQuestion, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    isCreate: boolean,
  ) => Promise<void>;
  onToggleActive: (q: SurveyQuestion) => Promise<void>;
  onDeleteQuestion: (id: string) => Promise<void>;
  onSwapOrder: (a: SurveyQuestion, b: SurveyQuestion) => Promise<void>;
  onSaveSetting: (s: Omit<StoreSetting, 'updatedAt'>) => Promise<void>;
}

const TYPE_LABELS: Record<QuestionType, string> = {
  rating: 'Skala 1–5',
  single_choice: 'Pilihan Tunggal',
  multi_choice: 'Pilihan Ganda',
  text: 'Teks / Saran',
};

interface DraftQuestion {
  id?: string;
  isCreate: boolean;
  title: string;
  prompt: string;
  description: string;
  type: QuestionType;
  options: string[];
  minLabel: string;
  maxLabel: string;
  imageUrl: string;
  metricKey: string;
  order: number;
  required: boolean;
  active: boolean;
}

export function QuestionsEditorTab({
  questions,
  isSeeded,
  setting,
  loading,
  onSeedDefaults,
  onSaveQuestion,
  onToggleActive,
  onDeleteQuestion,
  onSwapOrder,
  onSaveSetting,
}: QuestionsEditorTabProps) {
  const [draft, setDraft] = useState<DraftQuestion | null>(null);
  const [newOptionText, setNewOptionText] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [storeFormOpen, setStoreFormOpen] = useState(false);
  const [storeForm, setStoreForm] = useState<Omit<StoreSetting, 'updatedAt'>>({
    storeName: setting.storeName,
    welcomeTitle: setting.welcomeTitle,
    welcomeSubtitle: setting.welcomeSubtitle,
    thankYouTitle: setting.thankYouTitle,
    thankYouMessage: setting.thankYouMessage,
  });
  const [savingSetting, setSavingSetting] = useState(false);
  const [settingSavedMsg, setSettingSavedMsg] = useState(false);

  const ensureSeededBeforeEdit = async () => {
    if (!isSeeded) {
      setSeeding(true);
      try {
        await onSeedDefaults();
      } finally {
        setSeeding(false);
      }
    }
  };

  const openCreateModal = () => {
    setUploadNotice(null);
    setEditorError(null);
    setNewOptionText('');
    setDraft({
      isCreate: true,
      title: '',
      prompt: '',
      description: '',
      type: 'single_choice',
      options: ['Sangat Baik', 'Baik', 'Cukup'],
      minLabel: 'Sangat Kurang',
      maxLabel: 'Sangat Baik',
      imageUrl: '',
      metricKey: 'custom',
      order: questions.length,
      required: true,
      active: true,
    });
  };

  const openEditModal = (q: SurveyQuestion) => {
    setUploadNotice(null);
    setEditorError(null);
    setNewOptionText('');
    setDraft({
      id: q.id,
      isCreate: false,
      title: q.title,
      prompt: q.prompt,
      description: q.description || '',
      type: q.type,
      options: [...q.options],
      minLabel: q.minLabel || 'Sangat Kurang',
      maxLabel: q.maxLabel || 'Sangat Baik',
      imageUrl: q.imageUrl || '',
      metricKey: q.metricKey || 'custom',
      order: q.order,
      required: q.required,
      active: q.active,
    });
  };

  const handleAddOption = () => {
    if (!draft) return;
    const trimmed = newOptionText.trim().slice(0, FIELD_LIMITS.optionLabel);
    if (!trimmed) return;
    if (draft.options.length >= FIELD_LIMITS.maxOptions) {
      setEditorError(`Maksimal ${FIELD_LIMITS.maxOptions} pilihan per pertanyaan.`);
      return;
    }
    setDraft({ ...draft, options: [...draft.options, trimmed] });
    setNewOptionText('');
    setEditorError(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    if (!file.type.startsWith('image/')) {
      setUploadNotice('Mohon pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setUploadNotice('Ukuran gambar maksimal 3 MB.');
      return;
    }
    setUploading(true);
    setUploadNotice(null);
    try {
      const url = await uploadImageToStorage(file);
      setDraft({ ...draft, imageUrl: url });
      setUploadNotice('Gambar berhasil diunggah.');
    } catch {
      setUploadNotice(
        'Upload ke Storage belum aktif di proyek ini. Anda dapat memilih foto dari Galeri Toko atau menempelkan tautan URL gambar langsung di bawah.',
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveDraft = async () => {
    if (!draft) return;
    if (!draft.title.trim() || !draft.prompt.trim()) {
      setEditorError('Judul kategori dan teks pertanyaan wajib diisi.');
      return;
    }
    if (
      (draft.type === 'single_choice' || draft.type === 'multi_choice') &&
      draft.options.filter((o) => o.trim()).length < 2
    ) {
      setEditorError('Tambahkan minimal 2 pilihan jawaban.');
      return;
    }

    setSaving(true);
    setEditorError(null);
    try {
      await ensureSeededBeforeEdit();
      await onSaveQuestion(
        {
          id: draft.id,
          title: draft.title.trim(),
          prompt: draft.prompt.trim(),
          description: draft.description.trim(),
          type: draft.type,
          options: draft.options.map((o) => o.trim()).filter(Boolean),
          minLabel: draft.minLabel.trim(),
          maxLabel: draft.maxLabel.trim(),
          imageUrl: draft.imageUrl.trim(),
          metricKey: draft.metricKey,
          order: draft.order,
          required: draft.required,
          active: draft.active,
        },
        draft.isCreate,
      );
      setDraft(null);
    } catch {
      setEditorError('Gagal menyimpan pertanyaan. Periksa koneksi atau izin admin Anda.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStoreCopy = async () => {
    setSavingSetting(true);
    setSettingSavedMsg(false);
    try {
      await onSaveSetting(storeForm);
      setSettingSavedMsg(true);
      setTimeout(() => setSettingSavedMsg(false), 3000);
    } finally {
      setSavingSetting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 bg-white border border-[#E2E8F0] rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm text-[#475569]">
            Tambahkan, ubah, atur urutan, atau sisipkan gambar pada setiap pertanyaan survei.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Tambah Pertanyaan
        </button>
      </div>

      {/* First-time Database Sync Prompt */}
      {!isSeeded && (
        <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#1E3A8A] leading-relaxed">
            Saat ini survei menggunakan 7 pertanyaan bawaan. Simpan ke database agar setiap
            perubahan urutan, teks, dan gambar tersinkronisasi penuh.
          </p>
          <button
            type="button"
            onClick={() => void ensureSeededBeforeEdit()}
            disabled={seeding}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {seeding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Simpan Pertanyaan Awal
          </button>
        </div>
      )}

      {/* Question List */}
      <div className="space-y-3">
        {questions.map((q, index) => (
          <div
            key={q.id}
            className={`bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 transition-opacity ${
              q.active ? 'opacity-100' : 'opacity-60'
            }`}
          >
            {/* Thumbnail if image exists */}
            {q.imageUrl ? (
              <div className="w-full sm:w-20 h-32 sm:h-16 rounded-lg overflow-hidden shrink-0 bg-[#F1F5F9]">
                <ResilientImage
                  src={q.imageUrl}
                  alt={q.title}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="hidden sm:flex w-20 h-16 rounded-lg bg-[#F8FAFC] border border-dashed border-[#CBD5E1] items-center justify-center shrink-0 text-[#94A3B8]">
                <ImageIcon className="w-5 h-5" strokeWidth={1.5} />
              </div>
            )}

            {/* Text Content */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B] mb-1">
                <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#0F172A]">{q.title}</span>
                <span aria-hidden="true">·</span>
                <span>{TYPE_LABELS[q.type]}</span>
                {q.required && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Wajib</span>
                  </>
                )}
                {!q.active && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D97706] font-medium">Disembunyikan</span>
                  </>
                )}
              </div>
              <p className="text-sm sm:text-[15px] font-semibold text-[#0F172A] leading-snug">
                {q.prompt}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F1F5F9]">
              <button
                type="button"
                disabled={index === 0 || !isSeeded}
                onClick={() => void onSwapOrder(q, questions[index - 1])}
                className="p-2 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg disabled:opacity-30 cursor-pointer"
                title="Naikkan urutan"
                aria-label="Naikkan urutan"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={index === questions.length - 1 || !isSeeded}
                onClick={() => void onSwapOrder(q, questions[index + 1])}
                className="p-2 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg disabled:opacity-30 cursor-pointer"
                title="Turunkan urutan"
                aria-label="Turunkan urutan"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!isSeeded}
                onClick={() => void onToggleActive(q)}
                className="p-2 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg disabled:opacity-30 cursor-pointer"
                title={q.active ? 'Sembunyikan pertanyaan' : 'Tampilkan pertanyaan'}
                aria-label={q.active ? 'Sembunyikan pertanyaan' : 'Tampilkan pertanyaan'}
              >
                {q.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => openEditModal(q)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] hover:border-[#BFDBFE] rounded-lg transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
              {confirmDeleteId === q.id ? (
                <button
                  type="button"
                  disabled={!isSeeded}
                  onClick={async () => {
                    await onDeleteQuestion(q.id);
                    setConfirmDeleteId(null);
                  }}
                  className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg cursor-pointer"
                >
                  Hapus?
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!isSeeded}
                  onClick={() => setConfirmDeleteId(q.id)}
                  className="p-2 text-[#94A3B8] hover:text-[#DC2626] rounded-lg disabled:opacity-30 cursor-pointer"
                  title="Hapus pertanyaan"
                  aria-label="Hapus pertanyaan"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Store Welcome & Thank You Settings */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => {
            setStoreForm({
              storeName: setting.storeName,
              welcomeTitle: setting.welcomeTitle,
              welcomeSubtitle: setting.welcomeSubtitle,
              thankYouTitle: setting.thankYouTitle,
              thankYouMessage: setting.thankYouMessage,
            });
            setStoreFormOpen((prev) => !prev);
          }}
          className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
        >
          <div>
            <h3 className="font-display text-sm font-bold text-[#0F172A]">
              Pengaturan Teks Sambutan &amp; Penutup Survei
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Ubah kalimat di halaman awal dan halaman terima kasih pelanggan.
            </p>
          </div>
          <span className="text-xs font-medium text-[#1D4ED8] whitespace-nowrap">
            {storeFormOpen ? 'Tutup' : 'Ubah Teks'}
          </span>
        </button>

        {storeFormOpen && (
          <div className="px-5 pb-5 pt-2 border-t border-[#F1F5F9] space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  Nama Toko
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.storeName}
                  value={storeForm.storeName}
                  onChange={(e) => setStoreForm({ ...storeForm, storeName: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  Judul Halaman Awal
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.welcomeTitle}
                  value={storeForm.welcomeTitle}
                  onChange={(e) => setStoreForm({ ...storeForm, welcomeTitle: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                Subjudul / Pengantar Survei
              </label>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.welcomeSubtitle}
                value={storeForm.welcomeSubtitle}
                onChange={(e) => setStoreForm({ ...storeForm, welcomeSubtitle: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg resize-none"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  Judul Terima Kasih
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.thankYouTitle}
                  value={storeForm.thankYouTitle}
                  onChange={(e) => setStoreForm({ ...storeForm, thankYouTitle: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  Pesan Terima Kasih
                </label>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.thankYouMessage}
                  value={storeForm.thankYouMessage}
                  onChange={(e) => setStoreForm({ ...storeForm, thankYouMessage: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg resize-none"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              {settingSavedMsg && (
                <span className="text-xs font-medium text-[#059669]">Perubahan tersimpan</span>
              )}
              <button
                type="button"
                onClick={() => void handleSaveStoreCopy()}
                disabled={savingSetting}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg cursor-pointer disabled:opacity-60"
              >
                {savingSetting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Simpan Teks
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Question Modal */}
      <AnimatePresence>
        {draft && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setDraft(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white border-b border-[#E2E8F0] px-6 py-4 flex items-center justify-between z-10">
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  {draft.isCreate ? 'Tambah Pertanyaan Baru' : 'Edit Pertanyaan'}
                </h3>
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-lg cursor-pointer"
                  aria-label="Tutup"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                      Kategori Singkat *
                    </label>
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.questionTitle}
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      placeholder="Contoh: Pelayanan Staf"
                      className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                      Tipe Jawaban
                    </label>
                    <select
                      value={draft.type}
                      onChange={(e) => setDraft({ ...draft, type: e.target.value as QuestionType })}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white cursor-pointer"
                    >
                      <option value="rating">Skala 1–5 Bintang</option>
                      <option value="single_choice">Pilihan Tunggal</option>
                      <option value="multi_choice">Pilihan Ganda</option>
                      <option value="text">Isian Teks / Saran</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                    Teks Pertanyaan *
                  </label>
                  <textarea
                    rows={2}
                    maxLength={FIELD_LIMITS.questionPrompt}
                    value={draft.prompt}
                    onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
                    placeholder="Tuliskan pertanyaan yang ramah dan mudah dipahami..."
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                    Keterangan Tambahan (Opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.questionDescription}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    placeholder="Penjelasan singkat di bawah pertanyaan..."
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl"
                  />
                </div>

                {/* Rating Labels */}
                {draft.type === 'rating' && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                        Label Skor 1 (Terendah)
                      </label>
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.scaleLabel}
                        value={draft.minLabel}
                        onChange={(e) => setDraft({ ...draft, minLabel: e.target.value })}
                        className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                        Label Skor 5 (Tertinggi)
                      </label>
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.scaleLabel}
                        value={draft.maxLabel}
                        onChange={(e) => setDraft({ ...draft, maxLabel: e.target.value })}
                        className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl"
                      />
                    </div>
                  </div>
                )}

                {/* Choice Options Editor */}
                {(draft.type === 'single_choice' || draft.type === 'multi_choice') && (
                  <div>
                    <label className="block text-xs font-semibold text-[#475569] mb-2">
                      Daftar Pilihan Jawaban ({draft.options.length}/{FIELD_LIMITS.maxOptions})
                    </label>
                    <div className="space-y-2 mb-3">
                      {draft.options.map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={FIELD_LIMITS.optionLabel}
                            value={opt}
                            onChange={(e) => {
                              const next = [...draft.options];
                              next[idx] = e.target.value;
                              setDraft({ ...draft, options: next });
                            }}
                            className="flex-1 px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                options: draft.options.filter((_, i) => i !== idx),
                              })
                            }
                            className="p-2 text-[#94A3B8] hover:text-[#DC2626] rounded-lg cursor-pointer"
                            aria-label="Hapus pilihan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.optionLabel}
                        value={newOptionText}
                        onChange={(e) => setNewOptionText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddOption();
                          }
                        }}
                        placeholder="Tambah pilihan baru..."
                        className="flex-1 px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={handleAddOption}
                        className="px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        Tambah
                      </button>
                    </div>
                  </div>
                )}

                {/* Image Picker Section */}
                <div className="pt-4 border-t border-[#F1F5F9]">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-[#475569]">
                      Gambar Pertanyaan (Opsional)
                    </label>
                    {draft.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, imageUrl: '' })}
                        className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Hapus Gambar
                      </button>
                    )}
                  </div>

                  {draft.imageUrl && (
                    <div className="mb-3 h-40 w-full rounded-xl overflow-hidden bg-[#F1F5F9] border border-[#E2E8F0]">
                      <ResilientImage
                        src={draft.imageUrl}
                        alt="Pratinjau gambar pertanyaan"
                        className="w-full h-full object-cover"
                        fallbackLabel="Pratinjau tidak dapat dimuat"
                      />
                    </div>
                  )}

                  {/* Built-in Store Gallery */}
                  <p className="text-xs text-[#64748B] mb-2">Pilih dari Galeri Foto Toko:</p>
                  <div className="grid grid-cols-4 gap-2 mb-3">
                    {STORE_GALLERY_IMAGES.map((img) => {
                      const active = draft.imageUrl === img.url;
                      return (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => {
                            setDraft({ ...draft, imageUrl: img.url });
                            setUploadNotice(null);
                          }}
                          className={`group relative h-16 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                            active ? 'border-[#1D4ED8]' : 'border-transparent hover:border-[#CBD5E1]'
                          }`}
                          title={img.label}
                        >
                          <img
                            src={img.url}
                            alt={img.label}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>

                  {/* URL Input & File Upload */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      maxLength={FIELD_LIMITS.imageUrl}
                      value={draft.imageUrl}
                      onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                      placeholder="Atau tempel URL gambar (https://...)"
                      className="flex-1 px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                    />
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleFileUpload(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
                    >
                      {uploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      Unggah Gambar
                    </button>
                  </div>
                  {uploadNotice && (
                    <p className="text-xs text-[#475569] mt-2">{uploadNotice}</p>
                  )}
                </div>

                {/* Toggles */}
                <div className="flex flex-wrap items-center gap-6 pt-2">
                  <label className="inline-flex items-center gap-2 text-sm text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.required}
                      onChange={(e) => setDraft({ ...draft, required: e.target.checked })}
                      className="w-4 h-4 accent-[#1D4ED8]"
                    />
                    Wajib diisi pelanggan
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.active}
                      onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                      className="w-4 h-4 accent-[#1D4ED8]"
                    />
                    Tampilkan di survei aktif
                  </label>
                </div>

                {editorError && (
                  <p className="text-sm font-medium text-[#DC2626]" role="alert">
                    {editorError}
                  </p>
                )}
              </div>

              <div className="sticky bottom-0 bg-white border-t border-[#E2E8F0] px-6 py-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveDraft()}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Simpan Pertanyaan
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

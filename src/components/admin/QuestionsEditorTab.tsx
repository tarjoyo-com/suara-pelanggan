import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, Reorder, useDragControls } from 'framer-motion';
import {
  Check,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Loader2,
  MonitorPlay,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { STORE_GALLERY_IMAGES } from '../../data/defaultSurvey';
import {
  compressImageToDataUrl,
  isImageDataUrl,
} from '../../lib/surveyService';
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
  onReorderQuestions: (ordered: SurveyQuestion[]) => Promise<void>;
  onSaveSetting: (s: Omit<StoreSetting, 'updatedAt'>) => Promise<void>;
}

const TYPE_LABELS: Record<QuestionType, string> = {
  rating: 'Skala 1–5',
  single_choice: 'Pilihan Tunggal',
  multi_choice: 'Pilihan Ganda',
  short_text: 'Isian Singkat',
  text: 'Isian Panjang',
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

interface DraggableQuestionRowProps {
  q: SurveyQuestion;
  index: number;
  isSeeded: boolean;
  reordering: boolean;
  confirmDeleteId: string | null;
  onDragStart: () => void;
  onDragEnd: () => void;
  onToggleActive: (q: SurveyQuestion) => Promise<void>;
  onPreview: (q: SurveyQuestion, index: number) => void;
  onEdit: (q: SurveyQuestion) => void;
  onRequestDelete: (id: string) => void;
  onConfirmDelete: (id: string) => Promise<void>;
}

function DraggableQuestionRow({
  q,
  index,
  isSeeded,
  reordering,
  confirmDeleteId,
  onDragStart,
  onDragEnd,
  onToggleActive,
  onPreview,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
}: DraggableQuestionRowProps) {
  const dragControls = useDragControls();
  const canDrag = isSeeded && !reordering;

  return (
    <Reorder.Item
      as="div"
      value={q}
      dragListener={false}
      dragControls={dragControls}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      whileDrag={{
        scale: 1.015,
        zIndex: 20,
        boxShadow: '0 14px 30px -10px rgba(15, 23, 42, 0.16)',
      }}
      className={`relative bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 transition-colors ${
        q.active ? 'opacity-100' : 'opacity-65'
      }`}
    >
      {/* Top row on mobile / left side on desktop: drag handle + thumbnail + text */}
      <div className="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
        <button
          type="button"
          disabled={!canDrag}
          onPointerDown={(e) => {
            if (canDrag) {
              dragControls.start(e);
            }
          }}
          className="mt-1 sm:mt-0 p-1.5 -ml-1 text-[#94A3B8] hover:text-[#1D4ED8] hover:bg-[#EFF6FF] rounded-lg transition-colors cursor-grab active:cursor-grabbing touch-none select-none disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
          title={
            isSeeded
              ? 'Tahan dan geser untuk mengubah urutan pertanyaan'
              : 'Simpan pertanyaan awal terlebih dahulu untuk menggeser urutan'
          }
          aria-label="Geser urutan pertanyaan"
        >
          <GripVertical className="w-5 h-5" />
        </button>

        {/* Thumbnail if image exists */}
        {q.imageUrl ? (
          <div className="w-16 h-16 sm:w-20 sm:h-16 rounded-lg overflow-hidden shrink-0 bg-[#F1F5F9]">
            <ResilientImage
              src={q.imageUrl}
              alt={q.title}
              className="w-full h-full object-cover pointer-events-none"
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
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F1F5F9] justify-end sm:justify-start">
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
          onClick={() => onPreview(q, index)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE]/70 hover:bg-[#DBEAFE] rounded-lg transition-colors cursor-pointer"
          title="Lihat pratinjau tampilan pelanggan"
        >
          <MonitorPlay className="w-3.5 h-3.5" />
          Pratinjau
        </button>
        <button
          type="button"
          onClick={() => onEdit(q)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] hover:border-[#BFDBFE] rounded-lg transition-colors cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
          Edit
        </button>
        {confirmDeleteId === q.id ? (
          <button
            type="button"
            disabled={!isSeeded}
            onClick={() => void onConfirmDelete(q.id)}
            className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg cursor-pointer"
          >
            Hapus?
          </button>
        ) : (
          <button
            type="button"
            disabled={!isSeeded}
            onClick={() => onRequestDelete(q.id)}
            className="p-2 text-[#94A3B8] hover:text-[#DC2626] rounded-lg disabled:opacity-30 cursor-pointer"
            title="Hapus pertanyaan"
            aria-label="Hapus pertanyaan"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </Reorder.Item>
  );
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
  onReorderQuestions,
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
  const [localQuestions, setLocalQuestions] = useState<SurveyQuestion[]>(questions);
  const [reordering, setReordering] = useState(false);
  const [reorderStatus, setReorderStatus] = useState<string | null>(null);
  const isDraggingRef = useRef(false);
  const latestOrderRef = useRef<SurveyQuestion[]>(questions);

  useEffect(() => {
    if (!isDraggingRef.current) {
      setLocalQuestions(questions);
      latestOrderRef.current = questions;
    }
  }, [questions]);

  const handleDragStart = () => {
    isDraggingRef.current = true;
    setReorderStatus(null);
  };

  const handleLocalReorder = (next: SurveyQuestion[]) => {
    setLocalQuestions(next);
    latestOrderRef.current = next;
  };

  const handleDragEnd = () => {
    isDraggingRef.current = false;
    const nextList = latestOrderRef.current;
    const prevKey = questions.map((item) => item.id).join('|');
    const nextKey = nextList.map((item) => item.id).join('|');
    if (prevKey === nextKey || !isSeeded) return;

    setReordering(true);
    setReorderStatus('Menyimpan urutan...');
    void onReorderQuestions(nextList)
      .then(() => {
        setReorderStatus('Urutan tersimpan.');
        setTimeout(() => setReorderStatus(null), 2000);
      })
      .catch(() => {
        setLocalQuestions(questions);
        latestOrderRef.current = questions;
        setReorderStatus('Gagal menyimpan urutan pertanyaan.');
      })
      .finally(() => {
        setReordering(false);
      });
  };
  const [previewData, setPreviewData] = useState<{
    question: Omit<SurveyQuestion, 'id' | 'createdAt' | 'updatedAt'>;
    index: number;
  } | null>(null);
  const [previewRating, setPreviewRating] = useState<number>(0);
  const [previewSingle, setPreviewSingle] = useState<string>('');
  const [previewMulti, setPreviewMulti] = useState<string[]>([]);
  const [previewText, setPreviewText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openPreview = (
    question: Omit<SurveyQuestion, 'id' | 'createdAt' | 'updatedAt'>,
    index: number,
  ) => {
    setPreviewRating(0);
    setPreviewSingle('');
    setPreviewMulti([]);
    setPreviewText('');
    setPreviewData({ question, index });
  };

  const [storeFormOpen, setStoreFormOpen] = useState(false);
  const [storeForm, setStoreForm] = useState<Omit<StoreSetting, 'updatedAt'>>({
    storeName: setting.storeName,
    welcomeTitle: setting.welcomeTitle,
    welcomeSubtitle: setting.welcomeSubtitle,
    heroImageUrl: setting.heroImageUrl ?? '',
    thankYouTitle: setting.thankYouTitle,
    thankYouMessage: setting.thankYouMessage,
  });
  const [uploadingHero, setUploadingHero] = useState(false);
  const [heroUploadNotice, setHeroUploadNotice] = useState<string | null>(null);
  const heroFileInputRef = useRef<HTMLInputElement>(null);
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
    const lowerName = file.name.toLowerCase();
    const isAllowedMime =
      file.type === 'image/jpeg' ||
      file.type === 'image/jpg' ||
      file.type === 'image/png' ||
      file.type === 'image/webp';
    const isAllowedExt =
      lowerName.endsWith('.jpg') ||
      lowerName.endsWith('.jpeg') ||
      lowerName.endsWith('.png') ||
      lowerName.endsWith('.webp');
    if (!isAllowedMime && !isAllowedExt) {
      setUploadNotice('Mohon pilih file gambar berformat JPG, JPEG, PNG, atau WebP.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadNotice('Ukuran file gambar maksimal 10 MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setUploading(true);
    setUploadNotice(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const approxKb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
      setDraft((prev) => (prev ? { ...prev, imageUrl: dataUrl } : prev));
      setUploadNotice(
        `Foto "${file.name}" siap dipakai (${approxKb} KB). Klik Simpan Pertanyaan untuk menerapkan.`,
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal memproses gambar. Pastikan file berupa JPG atau PNG yang tidak rusak.';
      setUploadNotice(msg);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const getEffectiveOptions = (d: DraftQuestion): string[] => {
    const base = d.options.map((o) => o.trim()).filter(Boolean);
    const pending = newOptionText.trim().slice(0, FIELD_LIMITS.optionLabel);
    if ((d.type === 'single_choice' || d.type === 'multi_choice') && pending) {
      return [...base, pending];
    }
    return base;
  };

  const handleSaveDraft = async () => {
    if (!draft) return;
    if (!draft.title.trim() || !draft.prompt.trim()) {
      setEditorError('Judul kategori dan teks pertanyaan wajib diisi.');
      return;
    }
    const effectiveOptions = getEffectiveOptions(draft);
    if (
      (draft.type === 'single_choice' || draft.type === 'multi_choice') &&
      effectiveOptions.length < 2
    ) {
      setEditorError('Tambahkan minimal 2 pilihan jawaban.');
      return;
    }
    if (
      (draft.type === 'single_choice' || draft.type === 'multi_choice') &&
      effectiveOptions.length > FIELD_LIMITS.maxOptions
    ) {
      setEditorError(`Maksimal ${FIELD_LIMITS.maxOptions} pilihan jawaban per pertanyaan.`);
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
          options:
            draft.type === 'single_choice' || draft.type === 'multi_choice'
              ? effectiveOptions
              : [],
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
      setNewOptionText('');
      setDraft(null);
    } catch {
      setEditorError('Gagal menyimpan pertanyaan. Periksa koneksi atau izin admin Anda.');
    } finally {
      setSaving(false);
    }
  };

  const handleHeroFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const isAllowedMime =
      file.type === 'image/jpeg' ||
      file.type === 'image/jpg' ||
      file.type === 'image/png' ||
      file.type === 'image/webp';
    const isAllowedExt =
      lowerName.endsWith('.jpg') ||
      lowerName.endsWith('.jpeg') ||
      lowerName.endsWith('.png') ||
      lowerName.endsWith('.webp');
    if (!isAllowedMime && !isAllowedExt) {
      setHeroUploadNotice('Mohon pilih file gambar berformat JPG, JPEG, PNG, atau WebP.');
      if (heroFileInputRef.current) heroFileInputRef.current.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setHeroUploadNotice('Ukuran file gambar maksimal 10 MB.');
      if (heroFileInputRef.current) heroFileInputRef.current.value = '';
      return;
    }
    setUploadingHero(true);
    setHeroUploadNotice(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const approxKb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
      setStoreForm((prev) => ({ ...prev, heroImageUrl: dataUrl }));
      setHeroUploadNotice(
        `Foto "${file.name}" siap dipakai (${approxKb} KB). Klik Simpan Perubahan untuk menerapkan ke halaman awal.`,
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal memproses gambar. Pastikan file berupa JPG atau PNG yang tidak rusak.';
      setHeroUploadNotice(msg);
    } finally {
      setUploadingHero(false);
      if (heroFileInputRef.current) heroFileInputRef.current.value = '';
    }
  };

  const handleSaveStoreCopy = async () => {
    setSavingSetting(true);
    setSettingSavedMsg(false);
    setHeroUploadNotice(null);
    try {
      await onSaveSetting(storeForm);
      setSettingSavedMsg(true);
      setTimeout(() => setSettingSavedMsg(false), 3000);
    } catch {
      setHeroUploadNotice('Gagal menyimpan pengaturan. Periksa koneksi internet atau izin admin Anda.');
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
            Tambahkan, ubah, atau sisipkan gambar. Tahan dan geser ikon titik enam di sisi kiri untuk mengubah urutan pertanyaan.
          </p>
          {reorderStatus && (
            <p className="text-xs font-medium text-[#1D4ED8] mt-1">{reorderStatus}</p>
          )}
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

      {/* Question List (Drag & Drop) */}
      <Reorder.Group
        as="div"
        axis="y"
        values={localQuestions}
        onReorder={handleLocalReorder}
        className="space-y-3"
      >
        {localQuestions.map((q, index) => (
          <DraggableQuestionRow
            key={q.id}
            q={q}
            index={index}
            isSeeded={isSeeded}
            reordering={reordering}
            confirmDeleteId={confirmDeleteId}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onToggleActive={onToggleActive}
            onPreview={openPreview}
            onEdit={openEditModal}
            onRequestDelete={setConfirmDeleteId}
            onConfirmDelete={async (id) => {
              await onDeleteQuestion(id);
              setConfirmDeleteId(null);
            }}
          />
        ))}
      </Reorder.Group>

      {/* Store Welcome & Thank You Settings */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => {
            setStoreForm({
              storeName: setting.storeName,
              welcomeTitle: setting.welcomeTitle,
              welcomeSubtitle: setting.welcomeSubtitle,
              heroImageUrl: setting.heroImageUrl ?? '',
              thankYouTitle: setting.thankYouTitle,
              thankYouMessage: setting.thankYouMessage,
            });
            setHeroUploadNotice(null);
            setStoreFormOpen((prev) => !prev);
          }}
          className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
        >
          <div>
            <h3 className="font-display text-sm font-bold text-[#0F172A]">
              Pengaturan Halaman Awal &amp; Penutup Survei
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Ubah atau hapus foto halaman awal serta kalimat sambutan dan terima kasih pelanggan.
            </p>
          </div>
          <span className="text-xs font-medium text-[#1D4ED8] whitespace-nowrap">
            {storeFormOpen ? 'Tutup' : 'Ubah Pengaturan'}
          </span>
        </button>

        {storeFormOpen && (
          <div className="px-5 pb-5 pt-3 border-t border-[#F1F5F9] space-y-5">
            {/* Welcome Hero Photo Picker */}
            <div className="pb-5 border-b border-[#F1F5F9]">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-[#475569]">
                  Foto Halaman Awal
                </label>
                {storeForm.heroImageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setStoreForm({ ...storeForm, heroImageUrl: '' });
                      setHeroUploadNotice(null);
                    }}
                    className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>

              {storeForm.heroImageUrl ? (
                <div className="mb-3 h-44 w-full sm:max-w-md rounded-xl overflow-hidden bg-[#F1F5F9] border border-[#E2E8F0]">
                  <ResilientImage
                    src={storeForm.heroImageUrl}
                    alt="Pratinjau foto halaman awal"
                    className="w-full h-full object-cover"
                    fallbackLabel="Pratinjau foto tidak dapat dimuat"
                  />
                </div>
              ) : (
                <div className="mb-3 px-4 py-5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] text-xs text-[#64748B]">
                  Tidak ada foto yang ditampilkan di halaman awal. Pilih gambar dari galeri, tempel URL, atau unggah foto baru untuk menampilkannya kembali.
                </div>
              )}

              <p className="text-xs text-[#64748B] mb-2">Pilih dari Galeri Foto Toko:</p>
              <div className="grid grid-cols-4 sm:max-w-md gap-2 mb-3">
                {STORE_GALLERY_IMAGES.map((img) => {
                  const active = storeForm.heroImageUrl === img.url;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => {
                        setStoreForm({ ...storeForm, heroImageUrl: img.url });
                        setHeroUploadNotice(null);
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

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  ref={heroFileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleHeroFileUpload(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => heroFileInputRef.current?.click()}
                  disabled={uploadingHero}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {uploadingHero ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  Upload JPG / PNG
                </button>
                <input
                  type="url"
                  maxLength={FIELD_LIMITS.imageUrl}
                  value={isImageDataUrl(storeForm.heroImageUrl) ? '' : (storeForm.heroImageUrl ?? '')}
                  onChange={(e) => {
                    setStoreForm({ ...storeForm, heroImageUrl: e.target.value });
                    setHeroUploadNotice(null);
                  }}
                  placeholder={
                    isImageDataUrl(storeForm.heroImageUrl)
                      ? 'Foto dari laptop sudah dipilih (atau tempel URL baru)'
                      : 'Atau tempel URL gambar (https://...)'
                  }
                  className="flex-1 px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>
              {heroUploadNotice && (
                <p className="text-xs text-[#475569] mt-2">{heroUploadNotice}</p>
              )}
            </div>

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
                Simpan Perubahan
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
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.22 }}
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
                      <option value="short_text">Isian Singkat</option>
                      <option value="text">Isian Panjang</option>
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
                          <span className="w-6 text-center text-xs font-mono font-semibold text-[#64748B] shrink-0">
                            {idx + 1}.
                          </span>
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
                        disabled={draft.options.length >= FIELD_LIMITS.maxOptions}
                        value={newOptionText}
                        onChange={(e) => setNewOptionText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddOption();
                          }
                        }}
                        placeholder={
                          draft.options.length >= FIELD_LIMITS.maxOptions
                            ? `Batas maksimal ${FIELD_LIMITS.maxOptions} pilihan tercapai`
                            : 'Tambah pilihan baru...'
                        }
                        className="flex-1 px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg disabled:bg-[#F8FAFC] disabled:text-[#94A3B8] disabled:cursor-not-allowed"
                      />
                      <button
                        type="button"
                        disabled={draft.options.length >= FIELD_LIMITS.maxOptions}
                        onClick={handleAddOption}
                        className="px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Tambah
                      </button>
                    </div>
                    {draft.options.length >= FIELD_LIMITS.maxOptions ? (
                      <p className="text-xs text-[#64748B] mt-1.5">
                        Maksimal {FIELD_LIMITS.maxOptions} pilihan jawaban per pertanyaan.
                      </p>
                    ) : (
                      newOptionText.trim() && (
                        <p className="text-xs text-[#1D4ED8] mt-1.5">
                          Klik <strong>Tambah</strong> atau langsung tekan <strong>Simpan</strong> agar pilihan ini ikut tersimpan.
                        </p>
                      )
                    )}
                  </div>
                )}

                {/* Image Picker Section */}
                <div className="pt-4 border-t border-[#F1F5F9]">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-[#475569]">
                      Gambar Pertanyaan (Opsional)
                    </label>
                    {draft.imageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setDraft({ ...draft, imageUrl: '' });
                          setUploadNotice(null);
                        }}
                        className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Hapus Gambar
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] mb-2.5">
                    Rasio ideal: <strong>1:1</strong> (mis. 1000×1000 px) atau <strong>4:5</strong> (potret, mis. 800×1000 px) dengan objek utama di tengah.
                  </p>

                  {draft.imageUrl && (
                    <div className="mb-3 w-full rounded-xl overflow-hidden bg-[#F6F8FA] border border-[#E2E8F0] p-2 flex items-center justify-center min-h-[120px]">
                      <ResilientImage
                        src={draft.imageUrl}
                        alt="Pratinjau gambar pertanyaan"
                        className="max-w-full max-h-72 w-auto h-auto object-contain rounded-lg"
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
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onChange={(e) => void handleFileUpload(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
                    >
                      {uploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      Upload JPG / PNG
                    </button>
                    <input
                      type="url"
                      maxLength={FIELD_LIMITS.imageUrl}
                      value={isImageDataUrl(draft.imageUrl) ? '' : draft.imageUrl}
                      onChange={(e) => {
                        setDraft({ ...draft, imageUrl: e.target.value });
                        setUploadNotice(null);
                      }}
                      placeholder={
                        isImageDataUrl(draft.imageUrl)
                          ? 'Foto dari laptop sudah dipilih (atau tempel URL baru)'
                          : 'Atau tempel URL gambar (https://...)'
                      }
                      className="flex-1 px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                    />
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

              <div className="sticky bottom-0 bg-white border-t border-[#E2E8F0] px-6 py-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    openPreview(
                      {
                        title: draft.title.trim() || 'Kategori Pertanyaan',
                        prompt: draft.prompt.trim() || 'Teks pertanyaan akan muncul di sini',
                        description: draft.description.trim(),
                        type: draft.type,
                        options: getEffectiveOptions(draft).slice(0, FIELD_LIMITS.maxOptions),
                        minLabel: draft.minLabel.trim(),
                        maxLabel: draft.maxLabel.trim(),
                        imageUrl: draft.imageUrl.trim(),
                        metricKey: draft.metricKey,
                        order: draft.order,
                        required: draft.required,
                        active: draft.active,
                      },
                      draft.isCreate ? questions.length : draft.order,
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <MonitorPlay className="w-3.5 h-3.5" />
                  Pratinjau
                </button>
                <div className="flex items-center gap-3">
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
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Customer Preview Modal */}
      <AnimatePresence>
        {previewData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setPreviewData(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[960px]"
            >
              <div className="flex items-center justify-between text-white mb-3 px-1">
                <span className="text-xs font-medium text-white/90">
                  Pratinjau Tampilan Pelanggan · Tidak menyimpan jawaban
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewData(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/15 hover:bg-white/25 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  Tutup Pratinjau
                </button>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-xl flex flex-col min-h-[460px] md:min-h-[520px]">
                <div className="h-1 w-full bg-[#EEF2F6] shrink-0">
                  <div
                    className="h-full bg-[#1D4ED8]"
                    style={{
                      width: `${Math.min(
                        100,
                        ((previewData.index + 1) / Math.max(1, questions.length)) * 100,
                      )}%`,
                    }}
                  />
                </div>

                <div
                  className={
                    previewData.question.imageUrl
                      ? 'flex-1 grid md:grid-cols-12 items-stretch'
                      : 'flex-1 p-6 sm:p-10 md:p-12 flex flex-col'
                  }
                >
                  {previewData.question.imageUrl && (
                    <div className="md:col-span-5 min-h-[200px] sm:min-h-[240px] md:min-h-0 bg-[#F8FAFC] md:bg-white md:border-r md:border-[#F1F5F9] flex items-center justify-center md:p-5">
                      <ResilientImage
                        src={previewData.question.imageUrl}
                        alt={previewData.question.title}
                        className="w-full h-full object-cover md:w-auto md:h-auto md:max-w-full md:max-h-[480px] md:object-contain md:rounded-xl"
                        fallbackLabel={previewData.question.title}
                      />
                    </div>
                  )}

                  <div
                    className={
                      previewData.question.imageUrl
                        ? 'md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between'
                        : 'flex-1 flex flex-col justify-between'
                    }
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#1D4ED8] mb-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="truncate">{previewData.question.title}</span>
                          {!previewData.question.required && (
                            <>
                              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                              <span className="text-[#64748B]">Opsional</span>
                            </>
                          )}
                        </div>
                        <span className="text-[#64748B] font-mono tabular-nums whitespace-nowrap shrink-0">
                          {previewData.index + 1} / {Math.max(1, questions.length)}
                        </span>
                      </div>

                      <h2 className="font-display text-[clamp(1.35rem,2.4vw,1.85rem)] font-bold leading-[1.24] tracking-[-0.02em] text-[#0F172A] mb-3">
                        {previewData.question.prompt}
                      </h2>

                      {previewData.question.description && (
                        <p className="text-sm sm:text-[15px] text-[#64748B] leading-relaxed mb-7">
                          {previewData.question.description}
                        </p>
                      )}

                      <div className={!previewData.question.description ? 'mt-6' : ''}>
                        {previewData.question.type === 'rating' && (
                          <div>
                            <div className="grid grid-cols-5 gap-2 sm:gap-3">
                              {[1, 2, 3, 4, 5].map((num) => {
                                const selected = previewRating === num;
                                return (
                                  <button
                                    key={num}
                                    type="button"
                                    onClick={() => setPreviewRating(num)}
                                    className={`flex flex-col items-center justify-center py-4 sm:py-5 rounded-xl border transition-all cursor-pointer ${
                                      selected
                                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#1D4ED8]/60'
                                    }`}
                                  >
                                    <Star
                                      className={`w-5 h-5 sm:w-6 sm:h-6 mb-2 ${
                                        selected
                                          ? 'fill-white text-white'
                                          : previewRating > 0 && num <= previewRating
                                            ? 'fill-[#1D4ED8] text-[#1D4ED8]'
                                            : 'text-[#94A3B8]'
                                      }`}
                                      strokeWidth={1.75}
                                    />
                                    <span className="font-mono text-base sm:text-lg font-semibold tabular-nums">
                                      {num}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                            <div className="flex items-center justify-between text-xs text-[#64748B] mt-3 px-0.5">
                              <span>{previewData.question.minLabel || 'Sangat Kurang'}</span>
                              <span>{previewData.question.maxLabel || 'Sangat Baik'}</span>
                            </div>
                          </div>
                        )}

                        {previewData.question.type === 'single_choice' && (
                          <div className="flex flex-col gap-2.5">
                            {previewData.question.options.map((opt, idx) => {
                              const selected = previewSingle === opt;
                              return (
                                <button
                                  key={`${opt}-${idx}`}
                                  type="button"
                                  onClick={() => setPreviewSingle(opt)}
                                  className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                                    selected
                                      ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#0F172A]'
                                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:bg-white'
                                  }`}
                                >
                                  <span
                                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-semibold shrink-0 ${
                                      selected
                                        ? 'bg-[#1D4ED8] text-white'
                                        : 'bg-white border border-[#CBD5E1] text-[#475569]'
                                    }`}
                                  >
                                    {selected ? (
                                      <Check className="w-4 h-4" />
                                    ) : (
                                      String.fromCharCode(65 + idx)
                                    )}
                                  </span>
                                  <span className="text-sm sm:text-[15px] font-medium leading-snug">
                                    {opt}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {previewData.question.type === 'multi_choice' && (
                          <div className="flex flex-col gap-2.5">
                            {previewData.question.options.map((opt, idx) => {
                              const selected = previewMulti.includes(opt);
                              return (
                                <button
                                  key={`${opt}-${idx}`}
                                  type="button"
                                  onClick={() =>
                                    setPreviewMulti((prev) =>
                                      prev.includes(opt)
                                        ? prev.filter((item) => item !== opt)
                                        : [...prev, opt],
                                    )
                                  }
                                  className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                                    selected
                                      ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#0F172A]'
                                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:bg-white'
                                  }`}
                                >
                                  <span
                                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                                      selected
                                        ? 'bg-[#1D4ED8] text-white'
                                        : 'bg-white border border-[#CBD5E1]'
                                    }`}
                                  >
                                    {selected && <Check className="w-3.5 h-3.5" />}
                                  </span>
                                  <span className="text-sm sm:text-[15px] font-medium leading-snug">
                                    {opt}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {previewData.question.type === 'short_text' && (
                          <input
                            type="text"
                            maxLength={FIELD_LIMITS.shortText}
                            value={previewText}
                            onChange={(e) => setPreviewText(e.target.value)}
                            placeholder="Pelanggan akan mengetik jawaban singkat di sini..."
                            className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-4 py-3.5 text-[15px] text-[#0F172A] placeholder:text-[#94A3B8]"
                          />
                        )}

                        {previewData.question.type === 'text' && (
                          <textarea
                            rows={4}
                            value={previewText}
                            onChange={(e) => setPreviewText(e.target.value)}
                            placeholder="Pelanggan akan mengetik jawaban panjang di sini..."
                            className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-4 py-3.5 text-[15px] text-[#0F172A] placeholder:text-[#94A3B8] resize-none"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

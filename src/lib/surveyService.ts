import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import {
  DEFAULT_QUESTIONS,
  DEFAULT_STORE_SETTING,
  SAMPLE_RESPONSES_DATA,
} from '../data/defaultSurvey';
import {
  AnswerValue,
  FIELD_LIMITS,
  StoreSetting,
  SurveyQuestion,
  SurveyResponse,
} from '../types/survey';
import { BOOTSTRAPPED_ADMIN_EMAIL, db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';

const QUESTIONS_CACHE_KEY = 'turja_cached_active_questions_v1';
const SETTING_CACHE_KEY = 'turja_cached_store_setting_v1';

function readCachedQuestions(): SurveyQuestion[] | null {
  try {
    const raw = window.localStorage.getItem(QUESTIONS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed as SurveyQuestion[];
  } catch {
    return null;
  }
}

function writeCachedQuestions(questions: SurveyQuestion[]): void {
  try {
    window.localStorage.setItem(QUESTIONS_CACHE_KEY, JSON.stringify(questions));
  } catch {
    // Ignore storage quota errors
  }
}

function readCachedStoreSetting(): StoreSetting | null {
  try {
    const raw = window.localStorage.getItem(SETTING_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoreSetting;
    if (!parsed || typeof parsed.storeName !== 'string') return null;
    return {
      ...parsed,
      updatedAt: parsed.updatedAt ? new Date(parsed.updatedAt) : null,
    };
  } catch {
    return null;
  }
}

function writeCachedStoreSetting(setting: StoreSetting): void {
  try {
    window.localStorage.setItem(SETTING_CACHE_KEY, JSON.stringify(setting));
  } catch {
    // Ignore storage quota errors
  }
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function clampScore(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(5, Math.round(num));
}

function toDateOrNull(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function mapQuestionDoc(id: string, data: Record<string, unknown>): SurveyQuestion {
  return {
    id,
    title: typeof data.title === 'string' ? data.title : '',
    prompt: typeof data.prompt === 'string' ? data.prompt : '',
    description: typeof data.description === 'string' ? data.description : undefined,
    type:
      data.type === 'rating' ||
      data.type === 'single_choice' ||
      data.type === 'multi_choice' ||
      data.type === 'short_text' ||
      data.type === 'text'
        ? data.type
        : 'text',
    options: Array.isArray(data.options)
      ? data.options.filter((item): item is string => typeof item === 'string').slice(0, FIELD_LIMITS.maxOptions)
      : [],
    minLabel: typeof data.minLabel === 'string' ? data.minLabel : undefined,
    maxLabel: typeof data.maxLabel === 'string' ? data.maxLabel : undefined,
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
    metricKey: typeof data.metricKey === 'string' ? data.metricKey : undefined,
    order: typeof data.order === 'number' ? data.order : 0,
    required: Boolean(data.required),
    active: Boolean(data.active),
    createdAt: toDateOrNull(data.createdAt),
    updatedAt: toDateOrNull(data.updatedAt),
  };
}

function mapResponseDoc(id: string, data: Record<string, unknown>): SurveyResponse {
  return {
    id,
    submittedAt: toDateOrNull(data.submittedAt),
    customerName: typeof data.customerName === 'string' ? data.customerName : '',
    whatsappNumber: typeof data.whatsappNumber === 'string' ? data.whatsappNumber : '',
    satisfactionScore: clampScore(data.satisfactionScore),
    comfortScore: clampScore(data.comfortScore),
    priceScore: clampScore(data.priceScore),
    qualityScore: clampScore(data.qualityScore),
    sourceChoice: typeof data.sourceChoice === 'string' ? data.sourceChoice : '',
    reasonChoices: Array.isArray(data.reasonChoices)
      ? data.reasonChoices.filter((item): item is string => typeof item === 'string')
      : [],
    suggestionText: typeof data.suggestionText === 'string' ? data.suggestionText : '',
    answersMap:
      data.answersMap && typeof data.answersMap === 'object'
        ? (data.answersMap as Record<string, AnswerValue>)
        : {},
    isSample: Boolean(data.isSample),
  };
}

export async function checkIsUserAdmin(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified || !email) return false;
  if (email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchStoreSetting(): Promise<StoreSetting> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) return DEFAULT_STORE_SETTING;
    const data = snap.data();
    const updatedAt = toDateOrNull(data.updatedAt);
    const rawHero =
      typeof data.heroImageUrl === 'string'
        ? clampString(data.heroImageUrl, FIELD_LIMITS.heroImageUrl).trim()
        : '';
    const updatedMs = updatedAt?.getTime() ?? 0;
    const isStaleHero =
      !rawHero ||
      rawHero.includes('hero_turja_showroom') ||
      rawHero.includes('hero_turja_store_counter') ||
      rawHero.includes('hero_turja_counter_wide') ||
      rawHero.includes('hero_turja_handover') ||
      rawHero.includes('turja_hero_exact') ||
      (rawHero !== DEFAULT_STORE_SETTING.heroImageUrl &&
        updatedMs < Date.parse('2026-12-27T09:10:00Z'));

    const resolved: StoreSetting = {
      storeName: clampString(data.storeName, FIELD_LIMITS.storeName) || DEFAULT_STORE_SETTING.storeName,
      welcomeTitle: clampString(data.welcomeTitle, FIELD_LIMITS.welcomeTitle) || DEFAULT_STORE_SETTING.welcomeTitle,
      welcomeSubtitle: clampString(data.welcomeSubtitle, FIELD_LIMITS.welcomeSubtitle) || DEFAULT_STORE_SETTING.welcomeSubtitle,
      heroImageUrl: isStaleHero ? DEFAULT_STORE_SETTING.heroImageUrl : rawHero,
      thankYouTitle: clampString(data.thankYouTitle, FIELD_LIMITS.thankYouTitle) || DEFAULT_STORE_SETTING.thankYouTitle,
      thankYouMessage: clampString(data.thankYouMessage, FIELD_LIMITS.thankYouMessage) || DEFAULT_STORE_SETTING.thankYouMessage,
      updatedAt,
    };
    writeCachedStoreSetting(resolved);
    return resolved;
  } catch {
    return readCachedStoreSetting() ?? DEFAULT_STORE_SETTING;
  }
}

function sanitizeImageUrl(raw: string | undefined, maxLen: number): string {
  const cleaned = clampString(raw ?? '', maxLen);
  if (!cleaned) return '';
  if (
    cleaned.startsWith('https://') ||
    cleaned.startsWith('http://') ||
    cleaned.startsWith('/src/assets/images/') ||
    /^data:image\/(jpeg|jpg|png|webp);base64,/.test(cleaned)
  ) {
    return cleaned;
  }
  return '';
}

export async function saveStoreSetting(setting: Omit<StoreSetting, 'updatedAt'>): Promise<void> {
  const path = 'settings/store';
  const payload = {
    storeName: clampString(setting.storeName, FIELD_LIMITS.storeName) || 'Turja Computer',
    welcomeTitle: clampString(setting.welcomeTitle, FIELD_LIMITS.welcomeTitle) || DEFAULT_STORE_SETTING.welcomeTitle,
    welcomeSubtitle: clampString(setting.welcomeSubtitle, FIELD_LIMITS.welcomeSubtitle),
    heroImageUrl: sanitizeImageUrl(setting.heroImageUrl, FIELD_LIMITS.heroImageUrl),
    thankYouTitle: clampString(setting.thankYouTitle, FIELD_LIMITS.thankYouTitle) || DEFAULT_STORE_SETTING.thankYouTitle,
    thankYouMessage: clampString(setting.thankYouMessage, FIELD_LIMITS.thankYouMessage),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'settings', 'store'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchActiveQuestions(): Promise<{
  questions: SurveyQuestion[];
  usingDefaults: boolean;
}> {
  try {
    const q = query(collection(db, 'questions'), where('active', '==', true), limit(30));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { questions: DEFAULT_QUESTIONS, usingDefaults: true };
    }
    const items = snap.docs
      .map((d) => mapQuestionDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.order - b.order);
    writeCachedQuestions(items);
    return { questions: items, usingDefaults: false };
  } catch {
    const cached = readCachedQuestions();
    if (cached && cached.length > 0) {
      return { questions: cached, usingDefaults: false };
    }
    return { questions: DEFAULT_QUESTIONS, usingDefaults: true };
  }
}

export async function fetchAllQuestionsAdmin(): Promise<{
  questions: SurveyQuestion[];
  isSeeded: boolean;
}> {
  const path = 'questions';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { questions: DEFAULT_QUESTIONS, isSeeded: false };
    }
    const items = snap.docs
      .map((d) => mapQuestionDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.order - b.order);
    writeCachedQuestions(items.filter((item) => item.active));
    return { questions: items, isSeeded: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function buildQuestionPayload(
  question: Omit<SurveyQuestion, 'createdAt' | 'updatedAt'>,
  isCreate: boolean,
) {
  const optionsClean = question.options
    .map((o) => clampString(o, FIELD_LIMITS.optionLabel))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.maxOptions);

  const payload: Record<string, unknown> = {
    title: clampString(question.title, FIELD_LIMITS.questionTitle),
    prompt: clampString(question.prompt, FIELD_LIMITS.questionPrompt),
    type: question.type,
    options: question.type === 'single_choice' || question.type === 'multi_choice' ? optionsClean : [],
    order: Math.max(0, Math.min(1000, Math.round(question.order))),
    required: Boolean(question.required),
    active: Boolean(question.active),
    updatedAt: serverTimestamp(),
  };

  if (question.description?.trim()) {
    payload.description = clampString(question.description, FIELD_LIMITS.questionDescription);
  } else {
    payload.description = '';
  }
  if (question.minLabel?.trim()) {
    payload.minLabel = clampString(question.minLabel, FIELD_LIMITS.scaleLabel);
  } else {
    payload.minLabel = '';
  }
  if (question.maxLabel?.trim()) {
    payload.maxLabel = clampString(question.maxLabel, FIELD_LIMITS.scaleLabel);
  } else {
    payload.maxLabel = '';
  }
  if (question.imageUrl?.trim()) {
    payload.imageUrl = sanitizeImageUrl(question.imageUrl, FIELD_LIMITS.questionImageUrl);
  } else {
    payload.imageUrl = '';
  }
  if (question.metricKey?.trim()) {
    payload.metricKey = clampString(question.metricKey, FIELD_LIMITS.metricKey);
  } else {
    payload.metricKey = 'custom';
  }
  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

export async function seedDefaultQuestionsAdmin(): Promise<SurveyQuestion[]> {
  const path = 'questions';
  try {
    const batch = writeBatch(db);
    DEFAULT_QUESTIONS.forEach((q, idx) => {
      const refDoc = doc(db, path, q.id);
      batch.set(refDoc, buildQuestionPayload({ ...q, order: idx }, true));
    });
    await batch.commit();
    const res = await fetchAllQuestionsAdmin();
    return res.questions;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveQuestionAdmin(
  question: Omit<SurveyQuestion, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  isCreate: boolean,
): Promise<string> {
  const id = question.id && /^[a-zA-Z0-9_-]{1,128}$/.test(question.id)
    ? question.id
    : makeSafeId('q');
  const path = `questions/${id}`;
  try {
    const refDoc = doc(db, 'questions', id);
    if (isCreate) {
      await setDoc(refDoc, buildQuestionPayload({ ...question, id }, true));
    } else {
      await updateDoc(refDoc, buildQuestionPayload({ ...question, id }, false));
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function toggleQuestionActiveAdmin(question: SurveyQuestion): Promise<void> {
  const path = `questions/${question.id}`;
  try {
    await updateDoc(doc(db, 'questions', question.id), {
      active: !question.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuestionAdmin(id: string): Promise<void> {
  const path = `questions/${id}`;
  try {
    await deleteDoc(doc(db, 'questions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function reorderQuestionsAdmin(orderedIds: string[]): Promise<void> {
  if (orderedIds.length === 0) return;
  const path = 'questions';
  try {
    const batch = writeBatch(db);
    orderedIds.forEach((id, idx) => {
      batch.update(doc(db, 'questions', id), {
        order: Math.max(0, Math.min(1000, idx)),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function normalizeWhatsappInput(raw: string): string {
  return raw.replace(/[^0-9+\-\s]/g, '').trim().slice(0, FIELD_LIMITS.whatsappNumber);
}

export async function submitCustomerResponse(
  questions: SurveyQuestion[],
  answers: Record<string, AnswerValue>,
  customer?: { name?: string; whatsapp?: string },
): Promise<void> {
  const id = makeSafeId('resp');
  const path = `responses/${id}`;

  let customerName = clampString(customer?.name ?? '', FIELD_LIMITS.customerName);
  let whatsappNumber = normalizeWhatsappInput(customer?.whatsapp ?? '');

  let satisfactionScore = 0;
  let comfortScore = 0;
  let priceScore = 0;
  let qualityScore = 0;
  let sourceChoice = '';
  let reasonChoices: string[] = [];
  let suggestionText = '';

  const sanitizedMap: Record<string, AnswerValue> = {};
  const keys = Object.keys(answers).slice(0, FIELD_LIMITS.maxAnswersKeys);

  for (const key of keys) {
    const raw = answers[key];
    if (typeof raw === 'number') {
      sanitizedMap[key] = clampScore(raw);
    } else if (typeof raw === 'string') {
      sanitizedMap[key] = clampString(raw, FIELD_LIMITS.suggestionText);
    } else if (Array.isArray(raw)) {
      sanitizedMap[key] = raw
        .map((item) => clampString(item, FIELD_LIMITS.optionLabel))
        .filter(Boolean)
        .slice(0, FIELD_LIMITS.maxOptions);
    }
  }

  for (const q of questions) {
    const val = sanitizedMap[q.id];
    if (val === undefined) continue;
    switch (q.metricKey) {
      case 'satisfaction':
        satisfactionScore = clampScore(val);
        break;
      case 'comfort':
        comfortScore = clampScore(val);
        break;
      case 'price':
        priceScore = clampScore(val);
        break;
      case 'quality':
        qualityScore = clampScore(val);
        break;
      case 'source':
        sourceChoice = clampString(val, FIELD_LIMITS.sourceChoice);
        break;
      case 'reason':
        reasonChoices = Array.isArray(val)
          ? val.map((item) => clampString(item, FIELD_LIMITS.optionLabel)).filter(Boolean).slice(0, FIELD_LIMITS.maxOptions)
          : [];
        break;
      case 'suggestion':
        suggestionText = clampString(val, FIELD_LIMITS.suggestionText);
        break;
      default: {
        // Also populate name/WhatsApp automatically if added as custom text questions
        if (typeof val === 'string') {
          const titleLower = q.title.toLowerCase();
          if (!customerName && titleLower.includes('nama')) {
            customerName = clampString(val, FIELD_LIMITS.customerName);
          } else if (
            !whatsappNumber &&
            (titleLower.includes('whatsapp') ||
              titleLower.includes('no. wa') ||
              titleLower.includes('nomor wa') ||
              titleLower.includes('telepon') ||
              titleLower.includes('no hp') ||
              titleLower.includes('nomor hp'))
          ) {
            whatsappNumber = normalizeWhatsappInput(val);
          }
        }
        break;
      }
    }
  }

  const payload = {
    submittedAt: serverTimestamp(),
    customerName,
    whatsappNumber,
    satisfactionScore,
    comfortScore,
    priceScore,
    qualityScore,
    sourceChoice,
    reasonChoices,
    suggestionText,
    answersMap: sanitizedMap,
    isSample: false,
  };

  try {
    await setDoc(doc(db, 'responses', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchResponsesAdmin(): Promise<SurveyResponse[]> {
  const path = 'responses';
  try {
    const q = query(collection(db, path), orderBy('submittedAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapResponseDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteResponseAdmin(id: string): Promise<void> {
  const path = `responses/${id}`;
  try {
    await deleteDoc(doc(db, 'responses', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleResponsesAdmin(): Promise<void> {
  const path = 'responses';
  try {
    const batch = writeBatch(db);
    SAMPLE_RESPONSES_DATA.forEach((sample, idx) => {
      const id = makeSafeId(`sample${idx}`);
      const answersMap: Record<string, AnswerValue> = {
        q_satisfaction: sample.satisfactionScore,
        q_comfort: sample.comfortScore,
        q_source: sample.sourceChoice,
        q_reason: sample.reasonChoices,
        q_price: sample.priceScore,
        q_quality: sample.qualityScore,
        q_suggestion: sample.suggestionText,
      };
      batch.set(doc(db, path, id), {
        submittedAt: serverTimestamp(),
        customerName: sample.customerName,
        whatsappNumber: sample.whatsappNumber,
        satisfactionScore: sample.satisfactionScore,
        comfortScore: sample.comfortScore,
        priceScore: sample.priceScore,
        qualityScore: sample.qualityScore,
        sourceChoice: sample.sourceChoice,
        reasonChoices: sample.reasonChoices,
        suggestionText: sample.suggestionText,
        answersMap,
        isSample: true,
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function isImageDataUrl(val?: string): boolean {
  return typeof val === 'string' && val.startsWith('data:image/');
}

export async function compressImageToDataUrl(
  file: File,
  maxChars = 420000,
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('File gambar tidak dapat dibaca.'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan gambar.');
    }

    const attempts: Array<{ maxDim: number; qualities: number[]; mime: 'image/webp' | 'image/jpeg' }> = [
      { maxDim: 1080, qualities: [0.84, 0.74, 0.64, 0.54], mime: 'image/webp' },
      { maxDim: 800, qualities: [0.78, 0.66, 0.54, 0.44], mime: 'image/webp' },
      { maxDim: 1080, qualities: [0.82, 0.72, 0.6, 0.5], mime: 'image/jpeg' },
      { maxDim: 800, qualities: [0.76, 0.64, 0.52, 0.42], mime: 'image/jpeg' },
    ];

    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
      canvas.width = width;
      canvas.height = height;

      ctx.clearRect(0, 0, width, height);
      if (attempt.mime === 'image/jpeg') {
        ctx.fillStyle = '#F6F8FA';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0, width, height);

      for (const quality of attempt.qualities) {
        const dataUrl = canvas.toDataURL(attempt.mime, quality);
        if (
          dataUrl.startsWith('data:image/') &&
          dataUrl.length <= maxChars &&
          dataUrl.length <= FIELD_LIMITS.heroImageUrl
        ) {
          return dataUrl;
        }
      }
    }

    throw new Error('Ukuran gambar terlalu besar setelah dikompres. Coba gunakan foto lain yang lebih kecil.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadImageToStorage(file: File): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storage = getStorage();
  const storageRef = ref(storage, `survey_images/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export function exportResponsesToCSV(responses: SurveyResponse[]): void {
  const escapeCell = (val: string | number) => {
    const s = String(val ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const headers = [
    'ID',
    'Waktu Kirim',
    'Nama Pelanggan',
    'No. WhatsApp',
    'Kepuasan (1-5)',
    'Kenyamanan (1-5)',
    'Harga (1-5)',
    'Kualitas (1-5)',
    'Sumber Informasi',
    'Alasan Kunjungan',
    'Saran / Masukan',
    'Tipe Data',
  ];
  const rows = responses.map((r) => [
    escapeCell(r.id),
    escapeCell(r.submittedAt ? r.submittedAt.toLocaleString('id-ID') : '-'),
    escapeCell(r.customerName || '-'),
    escapeCell(r.whatsappNumber || '-'),
    r.satisfactionScore,
    r.comfortScore,
    r.priceScore,
    r.qualityScore,
    escapeCell(r.sourceChoice),
    escapeCell(r.reasonChoices.join('; ')),
    escapeCell(r.suggestionText),
    escapeCell(r.isSample ? 'Contoh' : 'Pelanggan'),
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `laporan-survei-turja-computer-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

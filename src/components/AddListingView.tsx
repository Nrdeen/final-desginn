import { StyledSelect } from './StyledSelect';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Film,
  Gavel,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import type {
  CommissionEligibility,
  CommissionSettings,
} from '../lib/commission';
import type {
  Breed,
  Category,
  Listing,
  LivestockSex,
  Region,
  UploadedMedia,
} from '../types/marketplace';
import { formatPriceSar, STOCK_GALLERY_OPTIONS } from '../lib/format';
import {
  computeHerdSummary,
  filterSubCategoriesByParent,
} from '../lib/listing-validation';
import { normalizeSaudiMobileClient } from '../lib/auth-validation';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { SafeImage } from './SafeImage';
import { Modal } from './Modal';
import { ContextualHelpLink } from './help/ContextualHelpLink';

const MAX_IMAGES = 8;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_VIDEO_DURATION_SECONDS = 60;

interface DraftImageItem {
  key: string;
  url: string;
  label: string;
  mediaId?: string;
  sizeBytes?: number;
}

interface AddListingViewProps {
  categories: Category[];
  breeds: Breed[];
  regions: Region[];
  isAdmin: boolean;
  currentUserPhone?: string | null;
  onProfileCompleted?: () => Promise<void> | void;
  editingListing?: Listing | null;
  commissionSettings?: CommissionSettings | null;
  commissionEligibility?: CommissionEligibility | null;
  onCreate: (payload: Record<string, unknown>) => Promise<void>;
  onUpdate?: (listingId: string, payload: Record<string, unknown>) => Promise<void>;
  onCancel: () => void;
  onGoHome?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  pendingExternalNavigation?: boolean;
  onConfirmExternalNavigation?: () => void;
  onCancelExternalNavigation?: () => void;
}

function formatFileSize(bytes?: number, isEn = false): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} ${isEn ? 'KB' : 'ك.ب'}`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} ${isEn ? 'MB' : 'م.ب'}`;
}

function readVideoDurationSeconds(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      resolve(null);
      return;
    }
    const videoEl = document.createElement('video');
    const objectUrl = URL.createObjectURL(file);
    let settled = false;

    const finish = (val: number | null) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(objectUrl);
      videoEl.removeAttribute('src');
      videoEl.load();
      resolve(val);
    };

    const timer = window.setTimeout(() => finish(null), 4000);
    videoEl.preload = 'metadata';
    videoEl.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = videoEl.duration;
      finish(Number.isFinite(dur) && dur > 0 ? dur : null);
    };
    videoEl.onerror = () => {
      window.clearTimeout(timer);
      finish(null);
    };
    videoEl.src = objectUrl;
  });
}

export function AddListingView({
  categories,
  breeds,
  regions,
  isAdmin,
  currentUserPhone,
  onProfileCompleted,
  editingListing = null,
  commissionSettings = null,
  commissionEligibility = null,
  onCreate,
  onUpdate,
  onCancel,
  onGoHome,
  onDirtyChange,
  pendingExternalNavigation = false,
  onConfirmExternalNavigation,
  onCancelExternalNavigation,
}: AddListingViewProps) {
  const { isEn } = useI18n();
  const isEditing = Boolean(editingListing);
  const needsPhoneCompletion = !isEditing && currentUserPhone === null;
  const [completionPhone, setCompletionPhone] = useState('');
  const [completionBusy, setCompletionBusy] = useState(false);
  const [completionError, setCompletionError] = useState('');
  const mainCategories = useMemo(
    () => categories.filter((c) => c.parentId === null),
    [categories]
  );

  const initialCategoryId = editingListing?.categoryId || mainCategories[0]?.id || 'cat_sheep';
  const initialFilteredSubs = useMemo(
    () => filterSubCategoriesByParent(categories, initialCategoryId),
    [categories, initialCategoryId]
  );
  const initialSubCategoryId =
    editingListing?.subCategoryId &&
    initialFilteredSubs.some((sub) => sub.id === editingListing.subCategoryId)
      ? editingListing.subCategoryId
      : 'auto';
  const initialBreedId = editingListing?.breedId || breeds[0]?.id || 'brd_naimi';
  const initialRegionId = editingListing?.regionId || regions[0]?.id || 'reg_riyadh';
  const initialCity = editingListing?.city || 'الرياض';
  const initialTitle = editingListing?.title || '';
  const initialPriceAmount = editingListing ? String(editingListing.priceAmount) : '1800';
  const initialSex: LivestockSex = editingListing?.sex || 'ذكر';
  const initialAgeMonths = editingListing ? String(editingListing.ageMonths) : '8';
  const initialWeightKg = editingListing ? String(editingListing.weightKg) : '45';
  const initialQuantity = editingListing ? String(editingListing.quantity) : '1';
  const initialSaleMode: 'open_bid' | 'fixed' = editingListing
    ? editingListing.allowPriceOffers || editingListing.isNegotiable
      ? 'open_bid'
      : 'fixed'
    : 'open_bid';
  const initialVaccinated = editingListing ? editingListing.vaccinated : true;
  const initialDescription = editingListing?.description || '';

  const initialImages = useMemo<DraftImageItem[]>(
    () =>
      editingListing
        ? [...(editingListing.images || [])]
            .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
            .map((img, idx) => ({
              key: img.mediaId || img.id || `init-${idx}`,
              url: img.url,
              label: img.mediaId ? `صورة مرفوعة ${idx + 1}` : `صورة ${idx + 1}`,
              mediaId: img.mediaId ?? undefined,
            }))
        : [],
    [editingListing]
  );

  const initialVideo = useMemo<UploadedMedia | null>(
    () =>
      editingListing?.video?.url && editingListing.video.mediaId
        ? {
            id: editingListing.video.mediaId,
            url: editingListing.video.url,
            kind: 'video',
            mimeType: editingListing.video.mimeType || 'video/mp4',
            sizeBytes: editingListing.video.sizeBytes ?? 0,
            originalName: editingListing.video.originalName || 'فيديو الإعلان',
            createdAt: editingListing.updatedAt,
          }
        : null,
    [editingListing]
  );

  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [subCategoryId, setSubCategoryId] = useState(initialSubCategoryId);
  const [breedId, setBreedId] = useState(initialBreedId);
  const [regionId, setRegionId] = useState(initialRegionId);
  const [city, setCity] = useState(initialCity);
  const [title, setTitle] = useState(initialTitle);
  const [priceAmount, setPriceAmount] = useState(initialPriceAmount);
  const [sex, setSex] = useState<LivestockSex>(initialSex);
  const [ageMonths, setAgeMonths] = useState(initialAgeMonths);
  const [weightKg, setWeightKg] = useState(initialWeightKg);
  const [quantity, setQuantity] = useState(initialQuantity);
  const [saleMode, setSaleMode] = useState<'open_bid' | 'fixed'>(initialSaleMode);
  const [vaccinated, setVaccinated] = useState(initialVaccinated);
  const [description, setDescription] = useState(initialDescription);

  const initialMediaIds = useMemo(() => {
    const ids = new Set<string>();
    if (editingListing) {
      for (const img of editingListing.images || []) {
        if (img.mediaId) ids.add(img.mediaId);
      }
      if (editingListing.video?.mediaId) {
        ids.add(editingListing.video.mediaId);
      }
    }
    return ids;
  }, [editingListing]);

  // Media state: real uploaded photos + optional stock gallery + optional 1 video
  const [selectedImages, setSelectedImages] = useState<DraftImageItem[]>(initialImages);
  const [uploadedVideo, setUploadedVideo] = useState<UploadedMedia | null>(initialVideo);
  const [uploadingImagesCount, setUploadingImagesCount] = useState(0);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [imageDragOver, setImageDragOver] = useState(false);
  const [videoDragOver, setVideoDragOver] = useState(false);
  const [showStockPicker, setShowStockPicker] = useState(false);
  const [mediaError, setMediaError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [savedSuccessfully, setSavedSuccessfully] = useState(false);
  const [error, setError] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const requiresCommissionPledge =
    !isAdmin && (!isEditing || editingListing?.status === 'Draft');
  const [commissionPledgeAccepted, setCommissionPledgeAccepted] = useState<boolean>(
    Boolean(
      editingListing?.commissionPledgeAccepted ||
        (isEditing && editingListing?.status !== 'Draft')
    )
  );
  const [featuredRequested, setFeaturedRequested] = useState<boolean>(
    Boolean(editingListing?.featuredRequested)
  );

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  // Tracks ONLY media uploaded during this unsaved session (never initialMediaIds of saved listings)
  const sessionUploadedIdsRef = useRef<Set<string>>(new Set());
  const formTargetKey = editingListing?.id || '__new__';
  const activeFormKeyRef = useRef(formTargetKey);
  activeFormKeyRef.current = formTargetKey;
  const lastSyncedKeyRef = useRef(formTargetKey);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (lastSyncedKeyRef.current === formTargetKey) return;
    lastSyncedKeyRef.current = formTargetKey;

    const orphanedIds = Array.from(sessionUploadedIdsRef.current);
    sessionUploadedIdsRef.current.clear();
    for (const id of orphanedIds) {
      if (!initialMediaIds.has(id)) {
        api.deleteMedia(id).catch(() => {});
      }
    }

    setCategoryId(initialCategoryId);
    setSubCategoryId(initialSubCategoryId);
    setBreedId(initialBreedId);
    setRegionId(initialRegionId);
    setCity(initialCity);
    setTitle(initialTitle);
    setPriceAmount(initialPriceAmount);
    setSex(initialSex);
    setAgeMonths(initialAgeMonths);
    setWeightKg(initialWeightKg);
    setQuantity(initialQuantity);
    setSaleMode(initialSaleMode);
    setVaccinated(initialVaccinated);
    setDescription(initialDescription);
    setSelectedImages(initialImages);
    setUploadedVideo(initialVideo);
    setUploadingImagesCount(0);
    setUploadingVideo(false);
    setImageDragOver(false);
    setVideoDragOver(false);
    setShowStockPicker(false);
    setMediaError('');
    setSubmitting(false);
    submittingRef.current = false;
    setSavedSuccessfully(false);
    setError('');
    setShowCancelModal(false);
    setCommissionPledgeAccepted(
      Boolean(
        editingListing?.commissionPledgeAccepted ||
          (isEditing && editingListing?.status !== 'Draft')
      )
    );
    setFeaturedRequested(Boolean(editingListing?.featuredRequested));
    onDirtyChange?.(false);
  }, [
    formTargetKey,
    initialMediaIds,
    initialCategoryId,
    initialSubCategoryId,
    initialBreedId,
    initialRegionId,
    initialCity,
    initialTitle,
    initialPriceAmount,
    initialSex,
    initialAgeMonths,
    initialWeightKg,
    initialQuantity,
    initialSaleMode,
    initialVaccinated,
    initialDescription,
    initialImages,
    initialVideo,
    onDirtyChange,
  ]);

  const filteredSubCategories = useMemo(
    () => filterSubCategoriesByParent(categories, categoryId),
    [categories, categoryId]
  );

  const filteredBreeds = useMemo(
    () => breeds.filter((b) => b.categoryId === categoryId),
    [breeds, categoryId]
  );

  const herdSummary = useMemo(
    () => computeHerdSummary({ priceAmount, quantity }),
    [priceAmount, quantity]
  );

  const initialImageSignature = useMemo(
    () => initialImages.map((img) => img.key).join('|'),
    [initialImages]
  );
  const currentImageSignature = useMemo(
    () => selectedImages.map((img) => img.key).join('|'),
    [selectedImages]
  );

  const isDirty = useMemo(() => {
    if (savedSuccessfully) return false;
    return (
      categoryId !== initialCategoryId ||
      subCategoryId !== initialSubCategoryId ||
      breedId !== initialBreedId ||
      regionId !== initialRegionId ||
      city !== initialCity ||
      title !== initialTitle ||
      priceAmount !== initialPriceAmount ||
      sex !== initialSex ||
      ageMonths !== initialAgeMonths ||
      weightKg !== initialWeightKg ||
      quantity !== initialQuantity ||
      saleMode !== initialSaleMode ||
      vaccinated !== initialVaccinated ||
      description !== initialDescription ||
      currentImageSignature !== initialImageSignature ||
      (uploadedVideo?.id || null) !== (initialVideo?.id || null)
    );
  }, [
    savedSuccessfully,
    categoryId,
    initialCategoryId,
    subCategoryId,
    initialSubCategoryId,
    breedId,
    initialBreedId,
    regionId,
    initialRegionId,
    city,
    initialCity,
    title,
    initialTitle,
    priceAmount,
    initialPriceAmount,
    sex,
    initialSex,
    ageMonths,
    initialAgeMonths,
    weightKg,
    initialWeightKg,
    quantity,
    initialQuantity,
    saleMode,
    initialSaleMode,
    vaccinated,
    initialVaccinated,
    description,
    initialDescription,
    currentImageSignature,
    initialImageSignature,
    uploadedVideo?.id,
    initialVideo?.id,
  ]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (!isDirty || submitting || typeof window === 'undefined') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, submitting]);

  const cleanupSessionDraftUploads = () => {
    const idsToDelete = Array.from(sessionUploadedIdsRef.current);
    sessionUploadedIdsRef.current.clear();
    for (const id of idsToDelete) {
      if (!initialMediaIds.has(id)) {
        api.deleteMedia(id).catch(() => {});
      }
    }
  };

  const handleRequestCancel = () => {
    if (submitting) return;
    if (isDirty || sessionUploadedIdsRef.current.size > 0) {
      setShowCancelModal(true);
      return;
    }
    onCancel();
  };

  const handleKeepEditing = () => {
    setShowCancelModal(false);
    if (pendingExternalNavigation) {
      onCancelExternalNavigation?.();
    }
  };

  const handleConfirmDiscard = () => {
    setShowCancelModal(false);
    cleanupSessionDraftUploads();
    onDirtyChange?.(false);
    if (pendingExternalNavigation && onConfirmExternalNavigation) {
      onConfirmExternalNavigation();
    } else {
      onCancel();
    }
  };

  const handleUploadImageFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    setMediaError('');
    const remainingSlots = MAX_IMAGES - selectedImages.length;
    if (remainingSlots <= 0) {
      setMediaError(
        isEn
          ? `Maximum allowed images per listing is ${MAX_IMAGES}`
          : `الحد الأقصى للصور هو ${MAX_IMAGES} صور لكل إعلان`
      );
      return;
    }

    const batch = fileArray.slice(0, remainingSlots);
    if (fileArray.length > remainingSlots) {
      setMediaError(
        isEn
          ? `Only the first ${remainingSlots} images were accepted (max ${MAX_IMAGES} images)`
          : `تم قبول أول ${remainingSlots} صور فقط لأن الحد الأقصى ${MAX_IMAGES} صور`
      );
    }

    const validFiles: File[] = [];
    for (const file of batch) {
      const lower = file.name.toLowerCase();
      const isSupportedExt = /\.(jpe?g|png|webp)$/.test(lower);
      const isSupportedMime = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
      if (!isSupportedMime && !isSupportedExt) {
        setMediaError(
          isEn
            ? 'Unsupported image format. Allowed: JPG, PNG, WebP'
            : 'صيغة الصورة غير مدعومة. الصيغ المسموحة: JPG، PNG، WebP'
        );
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setMediaError(
          isEn
            ? `Image "${file.name}" exceeds the 5 MB limit`
            : `الصورة «${file.name}» تتجاوز الحد الأقصى المسموح (5 ميجابايت)`
        );
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    const uploadTargetKey = activeFormKeyRef.current;
    setUploadingImagesCount((c) => c + validFiles.length);
    for (const file of validFiles) {
      try {
        const res = await api.uploadMedia(file, 'image');
        if (activeFormKeyRef.current !== uploadTargetKey) {
          api.deleteMedia(res.media.id).catch(() => {});
          continue;
        }
        if (!initialMediaIds.has(res.media.id)) {
          sessionUploadedIdsRef.current.add(res.media.id);
        }
        setSelectedImages((prev) => {
          if (prev.length >= MAX_IMAGES) return prev;
          return [
            ...prev,
            {
              key: res.media.id,
              url: res.media.url,
              label: res.media.originalName || file.name,
              mediaId: res.media.id,
              sizeBytes: res.media.sizeBytes,
            },
          ];
        });
      } catch (err: any) {
        if (activeFormKeyRef.current === uploadTargetKey) {
          setMediaError(
            err?.message || (isEn ? `Failed to upload image ${file.name}` : `تعذر رفع الصورة ${file.name}`)
          );
        }
      } finally {
        if (activeFormKeyRef.current === uploadTargetKey) {
          setUploadingImagesCount((c) => Math.max(0, c - 1));
        }
      }
    }
  };

  const handleUploadVideoFile = async (files: FileList | File[]) => {
    const file = Array.from(files)[0];
    if (!file) return;

    setMediaError('');
    const lower = file.name.toLowerCase();
    const isSupportedExt = /\.(mp4|mov|webm)$/.test(lower);
    const isSupportedMime = ['video/mp4', 'video/quicktime', 'video/webm'].includes(file.type);
    if (!isSupportedMime && !isSupportedExt) {
      setMediaError(
        isEn
          ? 'Unsupported video format. Allowed: MP4, MOV, WebM'
          : 'صيغة الفيديو غير مدعومة. الصيغ المسموحة: MP4، MOV، WebM'
      );
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setMediaError(
        isEn
          ? 'Video size exceeds the 25 MB limit'
          : 'حجم الفيديو يتجاوز الحد الأقصى المسموح (25 ميجابايت)'
      );
      return;
    }

    const duration = await readVideoDurationSeconds(file);
    if (duration !== null && duration > MAX_VIDEO_DURATION_SECONDS) {
      setMediaError(
        isEn
          ? `Video duration (${Math.round(duration)}s) exceeds the 60s limit`
          : `مدة الفيديو (${Math.round(duration)} ثانية) تتجاوز الحد المسموح (60 ثانية)`
      );
      return;
    }

    const uploadTargetKey = activeFormKeyRef.current;
    const previousVideoId = uploadedVideo?.id;
    setUploadingVideo(true);
    try {
      const res = await api.uploadMedia(file, 'video');
      if (activeFormKeyRef.current !== uploadTargetKey) {
        api.deleteMedia(res.media.id).catch(() => {});
        return;
      }
      if (!initialMediaIds.has(res.media.id)) {
        sessionUploadedIdsRef.current.add(res.media.id);
      }
      setUploadedVideo(res.media);
      if (previousVideoId && !initialMediaIds.has(previousVideoId)) {
        sessionUploadedIdsRef.current.delete(previousVideoId);
        api.deleteMedia(previousVideoId).catch(() => {});
      }
    } catch (err: any) {
      if (activeFormKeyRef.current === uploadTargetKey) {
        setMediaError(
          err?.message || (isEn ? 'Failed to upload video, please try again' : 'تعذر رفع الفيديو، حاول مرة أخرى')
        );
      }
    } finally {
      if (activeFormKeyRef.current === uploadTargetKey) {
        setUploadingVideo(false);
      }
    }
  };

  const handleRemoveImage = (index: number) => {
    const target = selectedImages[index];
    setSelectedImages((prev) => prev.filter((_, idx) => idx !== index));
    if (target?.mediaId && !initialMediaIds.has(target.mediaId)) {
      sessionUploadedIdsRef.current.delete(target.mediaId);
      api.deleteMedia(target.mediaId).catch(() => {});
    }
  };

  const handleSetCover = (index: number) => {
    if (index <= 0 || index >= selectedImages.length) return;
    setSelectedImages((prev) => {
      const copy = [...prev];
      const [picked] = copy.splice(index, 1);
      copy.unshift(picked);
      return copy;
    });
  };

  const handleMoveImage = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= selectedImages.length) return;
    setSelectedImages((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[nextIdx];
      copy[nextIdx] = temp;
      return copy;
    });
  };

  const handleToggleStockImage = (url: string, label: string) => {
    setMediaError('');
    setSelectedImages((prev) => {
      const existsIdx = prev.findIndex((item) => !item.mediaId && item.url === url);
      if (existsIdx !== -1) {
        return prev.filter((_, i) => i !== existsIdx);
      }
      if (prev.length >= MAX_IMAGES) {
        setMediaError(`الحد الأقصى للصور هو ${MAX_IMAGES} صور لكل إعلان`);
        return prev;
      }
      return [
        ...prev,
        {
          key: `stock:${url}`,
          url,
          label,
        },
      ];
    });
  };

  const handleRemoveVideo = () => {
    if (!uploadedVideo) return;
    const videoId = uploadedVideo.id;
    setUploadedVideo(null);
    if (!initialMediaIds.has(videoId)) {
      sessionUploadedIdsRef.current.delete(videoId);
      api.deleteMedia(videoId).catch(() => {});
    }
  };

  const submitListingForm = async (requestedStatus?: 'Draft' | 'Pending') => {
    if (submittingRef.current || submitting) return;
    setError('');
    if (!title.trim() || !Number.isFinite(Number(priceAmount)) || Number(priceAmount) <= 0) {
      setError('يرجى إدخال عنوان واضح وسعر صحيح بالريال السعودي');
      return;
    }
    if (!herdSummary.isValidQuantity) {
      setError('يرجى إدخال عدد رؤوس صحيح يساوي ١ أو أكثر');
      return;
    }
    if (uploadingImagesCount > 0 || uploadingVideo) {
      setError('يرجى الانتظار حتى يكتمل رفع الصور والفيديو');
      return;
    }
    if (selectedImages.length === 0) {
      setError('يرجى رفع صورة واحدة على الأقل للحلال من جهازك أو اختيار صورة من المعرض');
      return;
    }
    if (requiresCommissionPledge && requestedStatus !== 'Draft' && !commissionPledgeAccepted) {
      setError('يرجى الموافقة على إقرار الأمانة بدفع عمولة الموقع قبل إرسال الإعلان للنشر');
      return;
    }

    const payload: Record<string, unknown> = {
      categoryId,
      subCategoryId,
      breedId,
      regionId,
      city: city.trim(),
      title: title.trim(),
      priceAmount: Number(priceAmount),
      expectedPrice: null,
      sex,
      ageMonths: Number(ageMonths),
      weightKg: Number(weightKg),
      quantity: Number(quantity),
      isNegotiable: saleMode === 'open_bid',
      allowPriceOffers: saleMode === 'open_bid',
      vaccinated,
      description: description.trim(),
      images: selectedImages.map((img, idx) => ({
        url: img.url,
        position: idx + 1,
        ...(img.mediaId ? { mediaId: img.mediaId } : {}),
      })),
      imageUrls: selectedImages.map((img) => img.url),
      videoMediaId: uploadedVideo ? uploadedVideo.id : null,
      commissionPledgeAccepted: isAdmin ? true : commissionPledgeAccepted,
      featuredRequested,
    };

    if (requestedStatus === 'Draft') {
      payload.status = 'Draft';
    } else if (
      isEditing &&
      editingListing &&
      (editingListing.status === 'Rejected' ||
        editingListing.status === 'Draft' ||
        editingListing.status === 'Expired')
    ) {
      payload.status = isAdmin ? 'Published' : 'Pending';
    }

    const submitTargetKey = activeFormKeyRef.current;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      // Clear session draft tracking and dirty flag before handler navigates away on success
      const uploadedBeforeSave = Array.from(sessionUploadedIdsRef.current);
      if (isEditing && editingListing && onUpdate) {
        setSavedSuccessfully(true);
        sessionUploadedIdsRef.current.clear();
        onDirtyChange?.(false);
        try {
          await onUpdate(editingListing.id, payload);
        } catch (err) {
          if (activeFormKeyRef.current === submitTargetKey) {
            setSavedSuccessfully(false);
            for (const id of uploadedBeforeSave) sessionUploadedIdsRef.current.add(id);
            onDirtyChange?.(true);
          }
          throw err;
        }
        const keptIds = new Set(
          selectedImages.map((img) => img.mediaId).filter((id): id is string => Boolean(id))
        );
        if (uploadedVideo?.id) keptIds.add(uploadedVideo.id);
        for (const oldId of initialMediaIds) {
          if (!keptIds.has(oldId)) {
            api.deleteMedia(oldId).catch(() => {});
          }
        }
      } else {
        setSavedSuccessfully(true);
        sessionUploadedIdsRef.current.clear();
        onDirtyChange?.(false);
        try {
          await onCreate(payload);
        } catch (err) {
          if (activeFormKeyRef.current === submitTargetKey) {
            setSavedSuccessfully(false);
            for (const id of uploadedBeforeSave) sessionUploadedIdsRef.current.add(id);
            onDirtyChange?.(true);
          }
          throw err;
        }
      }
    } catch (err: any) {
      if (activeFormKeyRef.current === submitTargetKey) {
        setError(err?.message || 'تعذر حفظ الإعلان');
      }
    } finally {
      if (activeFormKeyRef.current === submitTargetKey) {
        submittingRef.current = false;
        setSubmitting(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitListingForm();
  };

  const inputCls =
    'w-full h-[clamp(26px,6.4cqi,44px)] px-[clamp(6px,1.8cqi,12px)] rounded-[clamp(6px,1.5cqi,12px)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[clamp(8px,1.75cqi,14px)] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/75 focus:outline-none focus:border-[var(--color-green-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-gold)]/50 transition-colors [&>svg]:w-[clamp(9px,2cqi,15px)] [&>svg]:h-[clamp(9px,2cqi,15px)]';

  const labelCls =
    'block text-[clamp(7px,1.5cqi,12px)] font-semibold text-[var(--color-ink)] mb-[clamp(3px,0.8cqi,6px)] leading-tight';

  const isUploadingAny = uploadingImagesCount > 0 || uploadingVideo;
  const leaveModalOpen = showCancelModal || pendingExternalNavigation;

  const step1Done = Boolean(categoryId && breedId && regionId && city.trim());
  const step2Done = Boolean(
    title.trim() &&
      Number(priceAmount) > 0 &&
      herdSummary.isValidQuantity &&
      description.trim()
  );
  const step3Done = selectedImages.length > 0;

  const pledgeReady = !requiresCommissionPledge || commissionPledgeAccepted;
  const readinessCompletedCount = [step1Done, step2Done, step3Done, pledgeReady].filter(Boolean).length;
  const readinessPercent = Math.round((readinessCompletedCount / 4) * 100);

  return (
    <section className="bg-[var(--color-canvas)] transition-colors overflow-x-hidden pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:pb-0">
      {/* Clean Non-Decorative Form Header (Transactional Page) */}
      <header className="w-full border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto max-w-5xl [container-type:inline-size] px-[clamp(10px,3vw,32px)] py-[clamp(10px,2.4cqi,24px)] space-y-[clamp(8px,1.8cqi,16px)]">
          <div className="flex flex-row items-start justify-between gap-[clamp(8px,2cqi,16px)]">
            <div className="flex-1 min-w-0 space-y-[clamp(3px,0.8cqi,6px)]">
              <div className="flex flex-wrap items-center gap-[clamp(4px,1cqi,8px)] text-[clamp(7.5px,1.4cqi,12px)] text-[var(--color-muted)]">
                <button
                  type="button"
                  data-preserve-size
                  onClick={onGoHome || handleRequestCancel}
                  className="hover:text-[var(--color-ink)] hover:underline cursor-pointer"
                >
                  الرئيسية
                </button>
                <span data-preserve-size aria-hidden="true" className="text-[#C79A54]">/</span>
                <span data-preserve-size className="font-semibold text-[var(--color-ink)]">
                  {isEditing ? 'تعديل الإعلان' : 'إضافة إعلان جديد'}
                </span>
              </div>
              <h1
                data-preserve-size
                className="font-display text-[clamp(14px,3cqi,28px)] font-extrabold text-[var(--color-ink)] leading-tight"
              >
                {isEditing ? 'تعديل الإعلان' : 'إضافة إعلان جديد'}
              </h1>
              <p
                data-preserve-size
                className="max-w-2xl text-[clamp(7.5px,1.55cqi,14px)] text-[var(--color-muted)] leading-[1.45] sm:leading-relaxed"
              >
                {isEditing
                  ? editingListing?.status === 'Rejected'
                    ? 'صحّح الملاحظات المطلوبة واحفظ الإعلان لإعادة إرساله إلى قائمة المراجعة الإدارية.'
                    : editingListing?.status === 'Published' && !isAdmin
                    ? 'تنبيه: التعديلات الجوهرية على العنوان أو الوصف أو السعر أو المواصفات أو الصور والفيديو تعيد الإعلان إلى المراجعة الإدارية قبل الظهور مجدداً.'
                    : 'حدّث بيانات الإعلان أو أعد ترتيب الصور واختر صورة الغلاف أو أضف فيديو قصيراً ثم احفظ التعديلات.'
                  : isAdmin
                  ? 'سيتم نشر الإعلان مباشرة بصلاحية المشرف فور استكمال الحقول المطلوبة.'
                  : 'أدخل البيانات المنظمة بدقة وأرفق صوراً واضحة للحلال؛ يمر الإعلان بمراجعة المشرفين قبل الظهور في القائمة العامة.'}
              </p>
            </div>

            <div className="flex flex-row flex-nowrap items-center gap-[clamp(4px,1cqi,8px)] shrink-0">
              <ContextualHelpLink
                articleSlug="publish-a-listing"
                className="whitespace-nowrap !text-[clamp(7px,1.4cqi,12px)] !gap-[clamp(2px,0.5cqi,4px)] [&>svg]:w-[clamp(9px,1.6cqi,13px)] [&>svg]:h-[clamp(9px,1.6cqi,13px)]"
              />
              {isDirty && (
                <div
                  role="status"
                  data-preserve-size
                  className="min-h-[clamp(22px,4.5cqi,38px)] inline-flex items-center px-[clamp(5px,1.3cqi,12px)] py-[clamp(2px,0.6cqi,6px)] rounded-[clamp(6px,1.4cqi,12px)] bg-[var(--color-gold)]/15 border border-[var(--color-gold)]/40 text-[clamp(6.8px,1.3cqi,12px)] font-bold text-[var(--color-ink)] whitespace-nowrap"
                >
                  تغييرات غير محفوظة
                </div>
              )}
              <button
                type="button"
                data-preserve-size
                onClick={handleRequestCancel}
                disabled={submitting}
                className="min-h-[clamp(24px,4.8cqi,42px)] inline-flex items-center gap-[clamp(3px,0.9cqi,8px)] px-[clamp(6px,1.5cqi,14px)] py-[clamp(3px,0.8cqi,8px)] rounded-[clamp(6px,1.4cqi,12px)] border border-[var(--color-border)] bg-[var(--color-canvas)] hover:bg-[var(--color-surface-warm)] text-[clamp(7.5px,1.5cqi,14px)] font-semibold text-[var(--color-ink)] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <ArrowRight className="w-[clamp(9px,1.7cqi,15px)] h-[clamp(9px,1.7cqi,15px)] shrink-0" aria-hidden="true" />
                <span>{isEditing ? 'العودة إلى الإعلان' : 'رجوع / إلغاء'}</span>
              </button>
            </div>
          </div>

          {/* Compact Live Preview & Progress Strip */}
          <div className="grid grid-cols-12 gap-[clamp(4px,1.3cqi,12px)] items-center pt-[clamp(6px,1.3cqi,12px)] border-t border-[var(--color-border)]/70">
            <div className="col-span-5 flex items-center gap-[clamp(4px,1.3cqi,12px)] p-[clamp(4px,1.1cqi,10px)] rounded-[clamp(6px,1.4cqi,12px)] bg-[var(--color-canvas)] border border-[var(--color-border)] min-w-0">
              <div className="w-[clamp(24px,5.4cqi,48px)] h-[clamp(24px,5.4cqi,48px)] rounded-[clamp(4px,1cqi,8px)] overflow-hidden bg-[#FAF7F2] dark:bg-[#2A2018] border border-[var(--color-border)] shrink-0 flex items-center justify-center">
                {selectedImages[0]?.url ? (
                  <SafeImage
                    src={selectedImages[0].url}
                    alt={title.trim() || 'معاينة صورة الإعلان'}
                    width={96}
                    height={96}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImagePlus className="w-[clamp(11px,2.1cqi,18px)] h-[clamp(11px,2.1cqi,18px)] text-[#C79A54]" aria-hidden="true" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-[clamp(2px,0.8cqi,8px)] text-[clamp(6px,1.2cqi,11px)] text-[var(--color-muted)]">
                  <span data-preserve-size className="font-bold text-[#C79A54] shrink-0 whitespace-nowrap">
                    {saleMode === 'open_bid' ? 'على السوم' : 'بالحد'}
                  </span>
                  <span data-preserve-size className="tabular-nums font-semibold truncate">
                    جاهزية {readinessPercent}% ({readinessCompletedCount}/4)
                  </span>
                </div>
                <p
                  data-preserve-size
                  className="font-display text-[clamp(6.8px,1.35cqi,12px)] font-extrabold text-[var(--color-ink)] truncate mt-[clamp(1px,0.25cqi,2px)]"
                >
                  {title.trim() || 'عنوان العرض سيظهر هنا تلقائياً...'}
                </p>
                <div className="mt-[clamp(2px,0.45cqi,4px)] h-[clamp(2.5px,0.45cqi,4px)] rounded-full bg-[var(--color-border)] overflow-hidden">
                  <div
                    className="h-full bg-[#C79A54] transition-all duration-300"
                    style={{ width: `${readinessPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="col-span-7 grid grid-cols-4 gap-[clamp(2.5px,0.9cqi,8px)]">
              {[
                { href: '#step-classification', label: 'التصنيف والموقع', done: step1Done },
                { href: '#step-details', label: 'السعر والمواصفات', done: step2Done },
                { href: '#step-media', label: 'الصور والفيديو', done: step3Done },
                { href: '#step-media', label: 'تعهد العمولة', done: pledgeReady },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  data-preserve-size
                  className={`min-h-[clamp(24px,4.5cqi,38px)] px-[clamp(3px,1cqi,10px)] py-[clamp(2.5px,0.7cqi,6px)] rounded-[clamp(5px,1cqi,8px)] border text-[clamp(5.6px,1.25cqi,11px)] font-bold flex items-center justify-between gap-[clamp(2px,0.6cqi,6px)] transition-colors min-w-0 ${
                    item.done
                      ? 'bg-[var(--color-green)]/12 border-[var(--color-green)]/45 text-[var(--color-green-ink)] dark:text-[#C79A54]'
                      : 'bg-[var(--color-canvas)] border-[var(--color-border)] text-[var(--color-muted)] hover:border-[var(--color-border)]'
                  }`}
                >
                  <span data-preserve-size className="leading-tight truncate">{item.label}</span>
                  {item.done ? (
                    <Check className="w-[clamp(7px,1.45cqi,13px)] h-[clamp(7px,1.45cqi,13px)] shrink-0" aria-hidden="true" />
                  ) : (
                    <span data-preserve-size className="text-[clamp(6px,1.15cqi,10px)] opacity-70 shrink-0">○</span>
                  )}
                </a>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto [container-type:inline-size] px-[clamp(10px,3vw,32px)] py-[clamp(12px,3.8cqi,40px)] space-y-[clamp(10px,2.5cqi,24px)]">
        {isEditing && editingListing?.status === 'Rejected' && editingListing.rejectionReason && (
          <div
            role="note"
            data-preserve-size
            className="p-[clamp(8px,1.6cqi,14px)] rounded-[clamp(8px,1.5cqi,12px)] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-[clamp(7.5px,1.4cqi,12px)] text-red-800 dark:text-red-300"
          >
            <span data-preserve-size className="font-bold">سبب الرفض المسجل: </span>
            <span data-preserve-size>{editingListing.rejectionReason}</span>
          </div>
        )}

        {/* Step Progress & Phone Completion */}
        <div className="bg-[var(--color-cream)] rounded-[clamp(9px,1.9cqi,16px)] border border-[var(--color-border)] p-[clamp(8px,2.2cqi,20px)] space-y-[clamp(8px,1.8cqi,16px)]">
          {needsPhoneCompletion && (
            <div
              role="region"
              aria-label="إكمال بيانات الحساب"
              className="rounded-[clamp(7px,1.5cqi,12px)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[clamp(8px,2.1cqi,20px)] space-y-[clamp(6px,1.4cqi,12px)]"
            >
              <div className="space-y-[clamp(2px,0.5cqi,4px)]">
                <h2
                  data-preserve-size
                  className="font-display text-[clamp(9.5px,1.8cqi,16px)] font-bold text-[var(--color-ink)]"
                >
                  إكمال بيانات الحساب قبل نشر الإعلان
                </h2>
                <p
                  data-preserve-size
                  className="text-[clamp(7px,1.4cqi,12px)] text-[var(--color-muted)] leading-relaxed"
                >
                  لأنك سجلت عبر Google، يلزم إضافة رقم جوال سعودي صالح (05XXXXXXXX) لتمكين المشترين الموثقين من التواصل معك حول إعلاناتك.
                </p>
              </div>
              {completionError && (
                <p
                  role="alert"
                  data-preserve-size
                  className="p-[clamp(5px,1.2cqi,10px)] rounded-[clamp(5px,1cqi,8px)] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-[clamp(7px,1.35cqi,12px)] text-red-700 dark:text-red-300"
                >
                  {completionError}
                </p>
              )}
              <div className="flex flex-row items-center gap-[clamp(5px,1.2cqi,10px)]">
                <input
                  type="tel"
                  dir="ltr"
                  data-preserve-size
                  value={completionPhone}
                  onChange={(e) => setCompletionPhone(e.target.value)}
                  placeholder="05XXXXXXXX"
                  aria-label="رقم الجوال السعودي لإكمال بيانات الحساب"
                  className="flex-1 min-w-0 h-[clamp(26px,5.2cqi,44px)] px-[clamp(6px,1.5cqi,12px)] rounded-[clamp(6px,1.4cqi,12px)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[clamp(8px,1.6cqi,14px)] text-[var(--color-ink)] text-right tabular-nums focus:outline-none focus:border-[var(--color-green-ink)]"
                />
                <button
                  type="button"
                  data-preserve-size
                  disabled={completionBusy}
                  onClick={async () => {
                    setCompletionError('');
                    const normalized = normalizeSaudiMobileClient(completionPhone);
                    if (!normalized) {
                      setCompletionError('رقم الجوال غير صحيح، استخدم صيغة جوال سعودي مثل 05XXXXXXXX');
                      return;
                    }
                    setCompletionBusy(true);
                    try {
                      await api.completeProfile({ phone: normalized });
                      setCompletionPhone('');
                      await onProfileCompleted?.();
                    } catch (err: any) {
                      setCompletionError(err?.message || 'تعذر حفظ رقم الجوال');
                    } finally {
                      setCompletionBusy(false);
                    }
                  }}
                  className="min-h-[clamp(26px,5.2cqi,44px)] px-[clamp(8px,1.8cqi,16px)] py-[clamp(4px,0.9cqi,8px)] rounded-[clamp(6px,1.4cqi,12px)] bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] disabled:opacity-60 text-white text-[clamp(7.5px,1.5cqi,14px)] font-semibold inline-flex items-center justify-center gap-[clamp(4px,0.9cqi,8px)] cursor-pointer transition-colors shrink-0 whitespace-nowrap"
                >
                  {completionBusy && <Loader2 className="w-[clamp(9px,1.7cqi,15px)] h-[clamp(9px,1.7cqi,15px)] animate-spin" aria-hidden="true" />}
                  <span>{completionBusy ? 'جاري الحفظ...' : 'حفظ رقم الجوال والمتابعة'}</span>
                </button>
              </div>
            </div>
          )}

          {/* 3-Step Visual Progress Bar (identical 3-col layout on desktop & mobile) */}
          <nav
            aria-label="خطوات إعداد الإعلان"
            className="grid grid-cols-3 gap-[clamp(4px,1.2cqi,10px)] pt-[clamp(4px,0.9cqi,8px)] border-t border-[var(--color-border)]"
          >
            {[
              { href: '#step-classification', num: '1', label: 'التصنيف والموقع', done: step1Done },
              { href: '#step-details', num: '2', label: 'التفاصيل والسعر', done: step2Done },
              { href: '#step-media', num: '3', label: 'الصور والفيديو', done: step3Done },
            ].map((step) => (
              <a
                key={step.num}
                href={step.href}
                data-preserve-size
                className="min-h-[clamp(26px,4.8cqi,44px)] px-[clamp(5px,1.5cqi,14px)] py-[clamp(3px,0.9cqi,8px)] rounded-[clamp(6px,1.4cqi,12px)] bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-green-ink)] transition-colors flex items-center justify-between gap-[clamp(3px,0.9cqi,8px)] text-[clamp(6.8px,1.4cqi,12px)] font-semibold text-[var(--color-ink)] min-w-0"
              >
                <span data-preserve-size className="inline-flex items-center gap-[clamp(3px,0.9cqi,8px)] min-w-0">
                  <span
                    data-preserve-size
                    className={`w-[clamp(14px,2.7cqi,24px)] h-[clamp(14px,2.7cqi,24px)] rounded-[clamp(4px,0.9cqi,8px)] text-[clamp(6.8px,1.25cqi,11px)] font-extrabold tabular-nums flex items-center justify-center shrink-0 ${
                      step.done
                        ? 'bg-[var(--color-green)] text-white'
                        : 'bg-[var(--color-cream)] border border-[var(--color-border)] text-[var(--color-muted)]'
                    }`}
                  >
                    {step.num}
                  </span>
                  <span data-preserve-size className="truncate">{step.label}</span>
                </span>
                <span
                  data-preserve-size
                  className={`text-[clamp(6px,1.25cqi,11px)] font-semibold shrink-0 whitespace-nowrap ${
                    step.done ? 'text-[var(--color-green-ink)]' : 'text-[var(--color-muted)]'
                  }`}
                >
                  {step.done ? 'مكتمل' : 'مطلوب'}
                </span>
              </a>
            ))}
          </nav>
        </div>

        <form onSubmit={handleSubmit} className="space-y-[clamp(10px,2.5cqi,24px)]">
          {error && (
            <div
              role="alert"
              data-preserve-size
              className="p-[clamp(8px,1.8cqi,16px)] rounded-[clamp(7px,1.4cqi,12px)] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-[clamp(7.5px,1.5cqi,14px)] text-red-800 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {/* Section 1: Classification & Location */}
          <div
            id="step-classification"
            className="bg-[var(--color-surface)] rounded-[clamp(9px,1.9cqi,16px)] border border-[var(--color-border)] p-[clamp(10px,2.6cqi,24px)] space-y-[clamp(8px,2.1cqi,20px)] scroll-mt-24 sm:scroll-mt-20"
          >
            <div className="flex items-center gap-[clamp(6px,1.4cqi,12px)] pb-[clamp(6px,1.7cqi,16px)] border-b border-[var(--color-border)]">
              <span
                data-preserve-size
                className="w-[clamp(18px,3.6cqi,32px)] h-[clamp(18px,3.6cqi,32px)] rounded-[clamp(5px,1.3cqi,12px)] bg-[var(--color-green)] text-white font-display text-[clamp(8.5px,1.6cqi,14px)] font-extrabold tabular-nums flex items-center justify-center shrink-0"
              >
                1
              </span>
              <div className="min-w-0">
                <h2
                  data-preserve-size
                  className="font-display text-[clamp(10px,2.05cqi,18px)] font-bold text-[var(--color-ink)] leading-tight"
                >
                  1. التصنيف والموقع
                </h2>
                <p
                  data-preserve-size
                  className="text-[clamp(7px,1.4cqi,12px)] text-[var(--color-muted)] leading-snug"
                >
                  حدد نوع الحلال والسلالة والمنطقة الجغرافية لتسهيل وصول المشترين لإعلانك.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-[clamp(6px,1.8cqi,16px)]">
              <div className="min-w-0">
                <label htmlFor="add-cat" data-preserve-size className={labelCls}>
                  التصنيف الرئيسي
                </label>
                <StyledSelect
                  id="add-cat"
                  data-preserve-size
                  value={categoryId}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    setCategoryId(nextCat);
                    const nextSubs = filterSubCategoriesByParent(categories, nextCat);
                    if (subCategoryId !== 'auto' && !nextSubs.some((s) => s.id === subCategoryId)) {
                      setSubCategoryId('auto');
                    }
                    const firstBreed = breeds.find((b) => b.categoryId === nextCat);
                    if (firstBreed) setBreedId(firstBreed.id);
                  }}
                  className={inputCls}
                >
                  {mainCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </StyledSelect>
              </div>

              <div className="min-w-0">
                <label htmlFor="add-subcat" data-preserve-size className={labelCls}>
                  الفئة الفرعية (الغرض)
                </label>
                <StyledSelect
                  id="add-subcat"
                  data-preserve-size
                  value={subCategoryId}
                  onChange={(e) => setSubCategoryId(e.target.value)}
                  className={inputCls}
                >
                  <option value="auto">تصنيف تلقائي ذكي حسب العنوان والمواصفات</option>
                  {filteredSubCategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </StyledSelect>
                {filteredSubCategories.length === 0 && (
                  <p data-preserve-size className="mt-[clamp(2px,0.7cqi,6px)] text-[clamp(6.5px,1.25cqi,11px)] text-[var(--color-muted)]">
                    لا توجد فئات فرعية مخصصة لهذا التصنيف حالياً؛ سيُعتمد التصنيف التلقائي الذكي.
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label htmlFor="add-breed" data-preserve-size className={labelCls}>
                  السلالة
                </label>
                <StyledSelect
                  id="add-breed"
                  data-preserve-size
                  value={breedId}
                  onChange={(e) => setBreedId(e.target.value)}
                  className={inputCls}
                >
                  {(filteredBreeds.length > 0 ? filteredBreeds : breeds).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </StyledSelect>
              </div>

              <div className="min-w-0">
                <label htmlFor="add-region" data-preserve-size className={labelCls}>
                  المنطقة
                </label>
                <StyledSelect
                  id="add-region"
                  data-preserve-size
                  value={regionId}
                  onChange={(e) => setRegionId(e.target.value)}
                  className={inputCls}
                >
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </StyledSelect>
              </div>

              <div className="col-span-2 min-w-0">
                <label htmlFor="add-city" data-preserve-size className={labelCls}>
                  المدينة أو المحافظة
                </label>
                <input
                  id="add-city"
                  type="text"
                  data-preserve-size
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="مثال: الرياض، بريدة، حفر الباطن"
                  required
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Livestock Specs & Pricing */}
          <div
            id="step-details"
            className="bg-[var(--color-surface)] rounded-[clamp(9px,1.9cqi,16px)] border border-[var(--color-border)] p-[clamp(10px,2.6cqi,24px)] space-y-[clamp(9px,2.4cqi,24px)] scroll-mt-24 sm:scroll-mt-20"
          >
            <div className="flex items-center gap-[clamp(6px,1.4cqi,12px)] pb-[clamp(6px,1.7cqi,16px)] border-b border-[var(--color-border)]">
              <span
                data-preserve-size
                className="w-[clamp(18px,3.6cqi,32px)] h-[clamp(18px,3.6cqi,32px)] rounded-[clamp(5px,1.3cqi,12px)] bg-[var(--color-green)] text-white font-display text-[clamp(8.5px,1.6cqi,14px)] font-extrabold tabular-nums flex items-center justify-center shrink-0"
              >
                2
              </span>
              <div className="min-w-0">
                <h2
                  data-preserve-size
                  className="font-display text-[clamp(10px,2.05cqi,18px)] font-bold text-[var(--color-ink)] leading-tight"
                >
                  2. تفاصيل الحلال والسعر
                </h2>
                <p
                  data-preserve-size
                  className="text-[clamp(7px,1.4cqi,12px)] text-[var(--color-muted)] leading-snug"
                >
                  وضح المواصفات الفعلية والسعر للرأس الواحد مع حساب تلقائي لقيمة القطيع الإجمالية.
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="add-title" data-preserve-size className={labelCls}>
                عنوان الإعلان
              </label>
              <input
                id="add-title"
                type="text"
                data-preserve-size
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: جذعان نعيمي بلدي تربية مراح محصنة"
                required
                className={inputCls}
              />
            </div>

            {/* Sale Type Selector: Open Sowm vs Fixed Limit */}
            <div className="space-y-[clamp(4px,0.9cqi,8px)]">
              <span data-preserve-size className={labelCls}>
                طريقة البيع في السوق
              </span>
              <div className="grid grid-cols-2 gap-[clamp(6px,1.5cqi,12px)]" role="radiogroup" aria-label="طريقة البيع">
                <button
                  type="button"
                  role="radio"
                  data-preserve-size
                  aria-checked={saleMode === 'open_bid'}
                  onClick={() => setSaleMode('open_bid')}
                  className={`text-start rounded-[clamp(7px,1.4cqi,12px)] border p-[clamp(6px,1.6cqi,14px)] transition-all cursor-pointer flex items-start gap-[clamp(5px,1.4cqi,12px)] min-w-0 ${
                    saleMode === 'open_bid'
                      ? 'border-[#C79A54] bg-[#C79A54]/10 ring-1 ring-[#C79A54]/40'
                      : 'border-[var(--color-border)] bg-[var(--color-canvas)]/60 hover:border-[#C79A54]/50'
                  }`}
                >
                  <span
                    className={`w-[clamp(20px,4cqi,36px)] h-[clamp(20px,4cqi,36px)] rounded-[clamp(5px,1cqi,8px)] flex items-center justify-center shrink-0 ${
                      saleMode === 'open_bid'
                        ? 'bg-[#C79A54] text-[#1A140D]'
                        : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-muted)]'
                    }`}
                  >
                    <Gavel className="w-[clamp(10px,1.9cqi,17px)] h-[clamp(10px,1.9cqi,17px)]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span
                      data-preserve-size
                      className="block font-display text-[clamp(7.8px,1.55cqi,14px)] font-extrabold text-[var(--color-ink)] leading-tight"
                    >
                      على السوم (مفتوح للسومات)
                    </span>
                    <span
                      data-preserve-size
                      className="block text-[clamp(6.4px,1.25cqi,11px)] text-[var(--color-muted)] mt-[clamp(1.5px,0.3cqi,2px)] leading-snug sm:leading-relaxed"
                    >
                      يفتح للمزايدين تقديم سوماتهم المباشرة ويحق لك قبول أو رفض أي سومة.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  data-preserve-size
                  aria-checked={saleMode === 'fixed'}
                  onClick={() => setSaleMode('fixed')}
                  className={`text-start rounded-[clamp(7px,1.4cqi,12px)] border p-[clamp(6px,1.6cqi,14px)] transition-all cursor-pointer flex items-start gap-[clamp(5px,1.4cqi,12px)] min-w-0 ${
                    saleMode === 'fixed'
                      ? 'border-[#C79A54] bg-[#C79A54]/10 ring-1 ring-[#C79A54]/40'
                      : 'border-[var(--color-border)] bg-[var(--color-canvas)]/60 hover:border-[#C79A54]/50'
                  }`}
                >
                  <span
                    className={`w-[clamp(20px,4cqi,36px)] h-[clamp(20px,4cqi,36px)] rounded-[clamp(5px,1cqi,8px)] flex items-center justify-center shrink-0 ${
                      saleMode === 'fixed'
                        ? 'bg-[#3D2E20] text-[#E4D1AB]'
                        : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-muted)]'
                    }`}
                  >
                    <Tag className="w-[clamp(10px,1.9cqi,17px)] h-[clamp(10px,1.9cqi,17px)]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span
                      data-preserve-size
                      className="block font-display text-[clamp(7.8px,1.55cqi,14px)] font-extrabold text-[var(--color-ink)] leading-tight"
                    >
                      بالحد (سعر محدد)
                    </span>
                    <span
                      data-preserve-size
                      className="block text-[clamp(6.4px,1.25cqi,11px)] text-[var(--color-muted)] mt-[clamp(1.5px,0.3cqi,2px)] leading-snug sm:leading-relaxed"
                    >
                      يعرض السعر المطلوب مباشرة للشراء والتواصل بدون فتح سومات.
                    </span>
                  </span>
                </button>
              </div>
            </div>

            {/* Pricing + Quantity + Specs — identical 4-column desktop row across mobile & desktop */}
            <div className="grid grid-cols-4 gap-[clamp(4px,1.6cqi,16px)] items-end">
              <div className="min-w-0">
                <label htmlFor="add-price" data-preserve-size className={`${labelCls} truncate`}>
                  {saleMode === 'open_bid'
                    ? 'بداية السوم / الاسترشادي (ر.س)'
                    : 'السعر المطلوب للرأس (ر.س)'}
                </label>
                <input
                  id="add-price"
                  type="number"
                  data-preserve-size
                  inputMode="numeric"
                  min="100"
                  value={priceAmount}
                  onChange={(e) => setPriceAmount(e.target.value)}
                  required
                  className={`${inputCls} tabular-nums font-semibold`}
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="add-age" data-preserve-size className={`${labelCls} truncate`}>
                  العمر (أشهر)
                </label>
                <input
                  id="add-age"
                  type="number"
                  data-preserve-size
                  inputMode="numeric"
                  min="1"
                  value={ageMonths}
                  onChange={(e) => setAgeMonths(e.target.value)}
                  required
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="add-weight" data-preserve-size className={`${labelCls} truncate`}>
                  الوزن (كجم)
                </label>
                <input
                  id="add-weight"
                  type="number"
                  data-preserve-size
                  inputMode="numeric"
                  min="5"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  required
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="add-qty" data-preserve-size className={`${labelCls} truncate`}>
                  العدد (رأس)
                </label>
                <input
                  id="add-qty"
                  type="number"
                  data-preserve-size
                  inputMode="numeric"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                  aria-invalid={!herdSummary.isValidQuantity}
                  className={`${inputCls} tabular-nums font-semibold`}
                />
              </div>
            </div>

            {/* Live Livestock Quantity & Total Herd Value Feedback */}
            <div
              aria-live="polite"
              className="rounded-[clamp(7px,1.4cqi,12px)] border border-[var(--color-border)] bg-[var(--color-cream)]/70 p-[clamp(7px,1.7cqi,16px)] space-y-[clamp(5px,1.3cqi,12px)]"
            >
              <div className="flex flex-row items-center justify-between gap-[clamp(4px,1cqi,8px)]">
                <p
                  data-preserve-size
                  className="text-[clamp(7.2px,1.4cqi,12px)] font-bold text-[var(--color-green-ink)] truncate"
                >
                  ملخص الكمية وإجمالي قيمة القطيع
                </p>
                <span
                  data-preserve-size
                  className="text-[clamp(6.8px,1.35cqi,12px)] font-semibold text-[var(--color-muted)] tabular-nums whitespace-nowrap shrink-0"
                >
                  {herdSummary.quantity} رأس × {formatPriceSar(herdSummary.unitPrice)} للرأس
                </span>
              </div>

              <div className="grid grid-cols-2 gap-[clamp(6px,1.4cqi,12px)]">
                <div className="rounded-[clamp(6px,1.4cqi,12px)] bg-[var(--color-surface)] border border-[var(--color-border)] px-[clamp(7px,1.6cqi,14px)] py-[clamp(5px,1.3cqi,12px)]">
                  <p data-preserve-size className="text-[clamp(6.8px,1.35cqi,12px)] text-[var(--color-muted)]">
                    العدد المعلن
                  </p>
                  <p
                    data-preserve-size
                    className="mt-[clamp(1px,0.4cqi,4px)] font-display text-[clamp(10px,2.05cqi,18px)] font-extrabold text-[var(--color-ink)] tabular-nums"
                  >
                    {herdSummary.quantity} رأس
                  </p>
                </div>
                <div className="rounded-[clamp(6px,1.4cqi,12px)] bg-[var(--color-surface)] border border-[var(--color-border)] px-[clamp(7px,1.6cqi,14px)] py-[clamp(5px,1.3cqi,12px)]">
                  <p data-preserve-size className="text-[clamp(6.8px,1.35cqi,12px)] text-[var(--color-muted)]">
                    إجمالي قيمة القطيع المطلوبة
                  </p>
                  <p
                    data-preserve-size
                    className="mt-[clamp(1px,0.4cqi,4px)] font-display text-[clamp(10px,2.05cqi,18px)] font-extrabold text-[var(--color-green-ink)] tabular-nums"
                  >
                    {formatPriceSar(herdSummary.totalAskingValue)}
                  </p>
                </div>
              </div>

              {!herdSummary.isValidQuantity && (
                <p
                  role="alert"
                  data-preserve-size
                  className="text-[clamp(7px,1.35cqi,12px)] font-medium text-red-700 dark:text-red-300"
                >
                  يجب أن يكون عدد الرؤوس رقماً صحيحاً يساوي 1 أو أكثر لحساب إجمالي قيمة القطيع بدقة.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-[clamp(6px,1.5cqi,12px)] items-end pt-[clamp(1px,0.4cqi,4px)]">
              <div className="min-w-0">
                <label htmlFor="add-sex" data-preserve-size className={labelCls}>
                  الجنس
                </label>
                <StyledSelect
                  id="add-sex"
                  data-preserve-size
                  value={sex}
                  onChange={(e) => setSex(e.target.value as LivestockSex)}
                  className={inputCls}
                >
                  <option value="ذكر">ذكر</option>
                  <option value="أنثى">أنثى</option>
                  <option value="قطيع مختلط">قطيع مختلط</option>
                </StyledSelect>
              </div>

              <label
                data-preserve-size
                className="h-[clamp(26px,6.4cqi,44px)] px-[clamp(7px,1.6cqi,14px)] rounded-[clamp(6px,1.5cqi,12px)] border border-[var(--color-border)] bg-[var(--color-cream)]/40 hover:bg-[var(--color-cream)] inline-flex items-center gap-[clamp(5px,1.2cqi,10px)] text-[clamp(7.5px,1.55cqi,14px)] font-medium text-[var(--color-ink)] cursor-pointer transition-colors"
              >
                <input
                  type="checkbox"
                  checked={vaccinated}
                  onChange={(e) => setVaccinated(e.target.checked)}
                  className="w-[clamp(11px,1.9cqi,16px)] h-[clamp(11px,1.9cqi,16px)] accent-[#1A140D] shrink-0"
                />
                <span data-preserve-size className="truncate">محصّن بيطرياً</span>
              </label>
            </div>

            <div>
              <label htmlFor="add-desc" data-preserve-size className={labelCls}>
                الوصف الكامل والحالة الصحية
              </label>
              <textarea
                id="add-desc"
                rows={3}
                data-preserve-size
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اذكر نوع العلف، التحصينات، إمكانية التوصيل، وأي ملاحظات تهم المشتري..."
                required
                className="w-full p-[clamp(7px,1.6cqi,14px)] rounded-[clamp(6px,1.5cqi,12px)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[clamp(8px,1.65cqi,14px)] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/75 focus:outline-none focus:border-[var(--color-green-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-gold)]/50"
              />
            </div>
          </div>

          {/* Section 3: Device Image Upload + Reordering + Cover Selection + Optional Short Video */}
          <div
            id="step-media"
            className="bg-[var(--color-surface)] rounded-[clamp(9px,1.9cqi,16px)] border border-[var(--color-border)] p-[clamp(10px,2.6cqi,24px)] space-y-[clamp(9px,2.4cqi,24px)] scroll-mt-24 sm:scroll-mt-20"
          >
            <div className="flex flex-row items-center justify-between gap-[clamp(6px,1.4cqi,12px)] pb-[clamp(6px,1.7cqi,16px)] border-b border-[var(--color-border)]">
              <div className="flex items-center gap-[clamp(6px,1.4cqi,12px)] min-w-0">
                <span
                  data-preserve-size
                  className="w-[clamp(18px,3.6cqi,32px)] h-[clamp(18px,3.6cqi,32px)] rounded-[clamp(5px,1.3cqi,12px)] bg-[var(--color-green)] text-white font-display text-[clamp(8.5px,1.6cqi,14px)] font-extrabold tabular-nums flex items-center justify-center shrink-0"
                >
                  3
                </span>
                <div className="min-w-0">
                  <h2
                    data-preserve-size
                    className="font-display text-[clamp(10px,2.05cqi,18px)] font-bold text-[var(--color-ink)] leading-tight"
                  >
                    {isEn ? '3. Livestock Photos & Video' : '3. صور وفيديو الحلال'}
                  </h2>
                  <p
                    data-preserve-size
                    className="text-[clamp(7px,1.4cqi,12px)] text-[var(--color-muted)] mt-[clamp(1px,0.25cqi,2px)] leading-snug"
                  >
                    {isEn
                      ? `Upload real photos from your device (up to ${MAX_IMAGES} photos · 5 MB each) and optionally attach a short video.`
                      : `ارفع صوراً حقيقية من جهازك (حتى ${MAX_IMAGES} صور · 5 ميجابايت للصورة) مع إمكانية إرفاق فيديو قصير واحد.`}
                  </p>
                </div>
              </div>
              <span
                data-preserve-size
                className="px-[clamp(6px,1.4cqi,12px)] py-[clamp(2px,0.5cqi,4px)] rounded-[clamp(5px,1cqi,8px)] bg-[var(--color-cream)] border border-[var(--color-border)] text-[clamp(6.8px,1.35cqi,12px)] font-bold text-[var(--color-green-ink)] tabular-nums whitespace-nowrap shrink-0"
              >
                {isEn
                  ? `Photos: ${selectedImages.length} / ${MAX_IMAGES}`
                  : `الصور المرفقة: ${selectedImages.length} / ${MAX_IMAGES}`}
              </span>
            </div>

            {mediaError && (
              <div
                role="alert"
                data-preserve-size
                className="p-[clamp(7px,1.6cqi,14px)] rounded-[clamp(7px,1.4cqi,12px)] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-[clamp(7px,1.35cqi,12px)] text-red-700 dark:text-red-300"
              >
                {mediaError}
              </div>
            )}

            {/* Multi-Image Upload Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setImageDragOver(true);
              }}
              onDragLeave={() => setImageDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setImageDragOver(false);
                if (e.dataTransfer.files?.length) {
                  handleUploadImageFiles(e.dataTransfer.files);
                }
              }}
              className={`rounded-[clamp(9px,1.8cqi,16px)] border-2 border-dashed p-[clamp(10px,2.5cqi,24px)] transition-colors text-center ${
                imageDragOver
                  ? 'border-[var(--color-green-ink)] bg-[var(--color-cream)]'
                  : 'border-[var(--color-border)] bg-[var(--color-cream)]/40 hover:bg-[var(--color-cream)]/70'
              }`}
            >
              <input
                ref={imageInputRef}
                id="add-images-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    handleUploadImageFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
              <div className="flex flex-col items-center gap-[clamp(4px,1.1cqi,10px)]">
                <div className="w-[clamp(28px,5.2cqi,48px)] h-[clamp(28px,5.2cqi,48px)] rounded-[clamp(8px,1.7cqi,16px)] bg-[var(--color-green)]/10 text-[var(--color-green-ink)] flex items-center justify-center">
                  {uploadingImagesCount > 0 ? (
                    <Loader2 className="w-[clamp(14px,2.4cqi,22px)] h-[clamp(14px,2.4cqi,22px)] animate-spin" aria-hidden="true" />
                  ) : (
                    <ImagePlus className="w-[clamp(14px,2.4cqi,22px)] h-[clamp(14px,2.4cqi,22px)]" aria-hidden="true" />
                  )}
                </div>
                <p
                  data-preserve-size
                  className="text-[clamp(8px,1.6cqi,14px)] font-bold text-[var(--color-ink)]"
                >
                  {uploadingImagesCount > 0
                    ? isEn
                      ? `Uploading ${uploadingImagesCount} photo(s)...`
                      : `جاري رفع ${uploadingImagesCount} صورة...`
                    : isEn
                    ? 'Drag & drop livestock photos here, or select from your device'
                    : 'اسحب صور الحلال وأفلتها هنا، أو اختر من جهازك'}
                </p>
                <p
                  data-preserve-size
                  className="text-[clamp(6.8px,1.35cqi,12px)] text-[var(--color-muted)]"
                >
                  {isEn
                    ? 'Supported: JPG, PNG, WebP · Max 5 MB per photo'
                    : 'الصيغ المدعومة: JPG، PNG، WebP · الحد الأقصى 5 ميجابايت لكل صورة'}
                </p>
                <button
                  type="button"
                  data-preserve-size
                  disabled={selectedImages.length >= MAX_IMAGES}
                  onClick={() => imageInputRef.current?.click()}
                  className="mt-[clamp(2px,0.5cqi,4px)] min-h-[clamp(24px,4.8cqi,44px)] px-[clamp(10px,2.2cqi,20px)] py-[clamp(4px,0.9cqi,8px)] rounded-[clamp(6px,1.4cqi,12px)] bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[clamp(7.2px,1.4cqi,12px)] font-semibold inline-flex items-center gap-[clamp(4px,0.9cqi,8px)] cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-[clamp(9px,1.6cqi,14px)] h-[clamp(9px,1.6cqi,14px)]" aria-hidden="true" />
                  <span>{isEn ? 'Choose Photos from Device' : 'اختيار صور من الجهاز'}</span>
                </button>
              </div>
            </div>

            {/* Selected / Uploaded Images Preview + Reordering + Cover Selection (3 cols on mobile & desktop) */}
            {selectedImages.length > 0 && (
              <div className="space-y-[clamp(5px,1.3cqi,12px)]">
                <div className="flex items-center justify-between">
                  <span data-preserve-size className="text-[clamp(7px,1.35cqi,12px)] font-bold text-[var(--color-ink)]">
                    {isEn
                      ? 'Photo order (the first photo appears as the listing cover)'
                      : 'ترتيب الصور (الصورة الأولى تظهر كغلاف للإعلان)'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-[clamp(4px,1.5cqi,14px)]">
                  {selectedImages.map((img, idx) => {
                    const isCover = idx === 0;
                    return (
                      <div
                        key={img.key}
                        className={`rounded-[clamp(7px,1.4cqi,12px)] overflow-hidden border bg-[var(--color-surface)] flex flex-col min-w-0 ${
                          isCover
                            ? 'border-[var(--color-green-ink)] ring-2 ring-[var(--color-gold)]/55'
                            : 'border-[var(--color-border)]'
                        }`}
                      >
                        <div className="relative aspect-[4/3] bg-[var(--color-cream)]">
                          <SafeImage
                            src={img.url}
                            alt={img.label || (isEn ? `Photo ${idx + 1}` : `صورة ${idx + 1}`)}
                            className="w-full h-full object-cover"
                          />
                          {isCover && (
                            <span
                              data-preserve-size
                              className="absolute top-[clamp(3px,1cqi,10px)] start-[clamp(3px,1cqi,10px)] px-[clamp(4px,1cqi,10px)] py-[clamp(1px,0.45cqi,4px)] rounded-[clamp(4px,0.85cqi,8px)] bg-[var(--color-green)] text-white text-[clamp(5.8px,1.2cqi,11px)] font-bold inline-flex items-center gap-[clamp(2px,0.45cqi,4px)] shadow-sm"
                            >
                              <Star className="w-[clamp(7px,1.25cqi,11px)] h-[clamp(7px,1.25cqi,11px)] fill-[var(--color-gold)] text-[var(--color-gold)] shrink-0" aria-hidden="true" />
                              <span data-preserve-size className="whitespace-nowrap">{isEn ? 'Cover Photo' : 'صورة الغلاف'}</span>
                            </span>
                          )}
                          <span
                            data-preserve-size
                            className="absolute bottom-[clamp(3px,1cqi,10px)] end-[clamp(3px,1cqi,10px)] px-[clamp(4px,0.9cqi,8px)] py-[clamp(1px,0.25cqi,2px)] rounded-[clamp(3px,0.65cqi,6px)] bg-black/70 text-white text-[clamp(6px,1.2cqi,11px)] font-bold tabular-nums"
                          >
                            {idx + 1}
                          </span>
                        </div>

                        <div className="p-[clamp(4px,1.3cqi,12px)] space-y-[clamp(4px,1.1cqi,10px)] flex-1 flex flex-col justify-between bg-[var(--color-cream)]/35">
                          <div className="flex items-center justify-between gap-[clamp(3px,0.8cqi,8px)]">
                            <p data-preserve-size className="text-[clamp(6.4px,1.35cqi,12px)] font-medium text-[var(--color-ink)] truncate">
                              {img.label}
                            </p>
                            {img.sizeBytes && (
                              <span data-preserve-size className="text-[clamp(5.8px,1.2cqi,11px)] text-[var(--color-muted)] tabular-nums shrink-0">
                                {formatFileSize(img.sizeBytes, isEn)}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-[clamp(2px,0.6cqi,6px)] pt-[clamp(3px,0.9cqi,8px)] border-t border-[var(--color-border)]/70">
                            <div className="flex items-center gap-[clamp(2px,0.6cqi,6px)]">
                              <button
                                type="button"
                                data-preserve-size
                                onClick={() => handleMoveImage(idx, -1)}
                                disabled={idx === 0}
                                title={isEn ? 'Move earlier' : 'تقديم الصورة'}
                                aria-label={isEn ? `Move photo ${idx + 1} earlier` : `تقديم الصورة ${idx + 1}`}
                                className="min-w-[clamp(18px,4.6cqi,40px)] min-h-[clamp(18px,4.6cqi,40px)] rounded-[clamp(4px,1.2cqi,12px)] border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-cream)] text-[var(--color-ink)] flex items-center justify-center cursor-pointer disabled:opacity-40"
                              >
                                {isEn ? (
                                  <ChevronLeft className="w-[clamp(9px,1.8cqi,16px)] h-[clamp(9px,1.8cqi,16px)]" aria-hidden="true" />
                                ) : (
                                  <ChevronRight className="w-[clamp(9px,1.8cqi,16px)] h-[clamp(9px,1.8cqi,16px)]" aria-hidden="true" />
                                )}
                              </button>
                              <button
                                type="button"
                                data-preserve-size
                                onClick={() => handleMoveImage(idx, 1)}
                                disabled={idx === selectedImages.length - 1}
                                title={isEn ? 'Move later' : 'تأخير الصورة'}
                                aria-label={isEn ? `Move photo ${idx + 1} later` : `تأخير الصورة ${idx + 1}`}
                                className="min-w-[clamp(18px,4.6cqi,40px)] min-h-[clamp(18px,4.6cqi,40px)] rounded-[clamp(4px,1.2cqi,12px)] border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-cream)] text-[var(--color-ink)] flex items-center justify-center cursor-pointer disabled:opacity-40"
                              >
                                {isEn ? (
                                  <ChevronRight className="w-[clamp(9px,1.8cqi,16px)] h-[clamp(9px,1.8cqi,16px)]" aria-hidden="true" />
                                ) : (
                                  <ChevronLeft className="w-[clamp(9px,1.8cqi,16px)] h-[clamp(9px,1.8cqi,16px)]" aria-hidden="true" />
                                )}
                              </button>
                            </div>

                            <div className="flex items-center gap-[clamp(2px,0.6cqi,6px)]">
                              {!isCover && (
                                <button
                                  type="button"
                                  data-preserve-size
                                  onClick={() => handleSetCover(idx)}
                                  className="min-h-[clamp(18px,4.6cqi,40px)] px-[clamp(4px,1.2cqi,12px)] rounded-[clamp(4px,1.2cqi,12px)] border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-cream)] text-[clamp(5.8px,1.25cqi,12px)] font-semibold text-[var(--color-green-ink)] cursor-pointer whitespace-nowrap"
                                >
                                  {isEn ? 'Set as Cover' : 'تعيين كغلاف'}
                                </button>
                              )}
                              <button
                                type="button"
                                data-preserve-size
                                onClick={() => handleRemoveImage(idx)}
                                aria-label={isEn ? `Delete photo ${idx + 1}` : `حذف الصورة ${idx + 1}`}
                                title={isEn ? `Delete photo ${idx + 1}` : `حذف الصورة ${idx + 1}`}
                                className="min-w-[clamp(18px,4.6cqi,40px)] min-h-[clamp(18px,4.6cqi,40px)] rounded-[clamp(4px,1.2cqi,12px)] border border-red-200 dark:border-red-900/60 bg-[var(--color-surface)] hover:bg-red-50 dark:hover:bg-red-950/40 text-red-700 dark:text-red-300 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-[clamp(9px,1.8cqi,16px)] h-[clamp(9px,1.8cqi,16px)]" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Optional Stock Gallery Picker (5 cols on mobile & desktop) */}
            <div className="pt-[clamp(6px,1.3cqi,12px)] border-t border-[var(--color-border)]">
              <button
                type="button"
                data-preserve-size
                onClick={() => setShowStockPicker((prev) => !prev)}
                aria-expanded={showStockPicker}
                className="min-h-[clamp(24px,4.8cqi,44px)] inline-flex items-center gap-[clamp(3px,0.7cqi,6px)] text-[clamp(7.2px,1.4cqi,12px)] font-semibold text-[var(--color-green-ink)] hover:underline cursor-pointer"
              >
                <span>
                  {isEn
                    ? 'Select illustrative photo from platform gallery (optional)'
                    : 'اختيار صورة توضيحية من معرض المنصة (اختياري)'}
                </span>
                <ChevronDown
                  className={`w-[clamp(10px,1.6cqi,14px)] h-[clamp(10px,1.6cqi,14px)] transition-transform ${showStockPicker ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {showStockPicker && (
                <div className="mt-[clamp(6px,1.3cqi,12px)] grid grid-cols-5 gap-[clamp(3px,1.2cqi,12px)]">
                  {STOCK_GALLERY_OPTIONS.map((opt) => {
                    const selected = selectedImages.some((item) => !item.mediaId && item.url === opt.url);
                    return (
                      <button
                        key={opt.url}
                        type="button"
                        data-preserve-size
                        onClick={() => handleToggleStockImage(opt.url, opt.label)}
                        className={`rounded-[clamp(6px,1.3cqi,12px)] overflow-hidden border-2 text-right transition-all cursor-pointer min-w-0 ${
                          selected
                            ? 'border-[var(--color-green-ink)] ring-2 ring-[var(--color-gold)]/50'
                            : 'border-[var(--color-border)] opacity-85 hover:opacity-100'
                        }`}
                      >
                        <div className="aspect-[4/3]">
                          <SafeImage src={opt.url} alt={opt.label} className="w-full h-full object-cover" />
                        </div>
                        <p
                          data-preserve-size
                          className="px-[clamp(3px,0.9cqi,8px)] py-[clamp(2.5px,0.7cqi,6px)] text-[clamp(6px,1.3cqi,12px)] font-medium text-[var(--color-ink)] bg-[var(--color-cream)] truncate"
                        >
                          {opt.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Optional Single Short Video Upload */}
            <div className="pt-[clamp(8px,2.1cqi,20px)] border-t border-[var(--color-border)] space-y-[clamp(6px,1.3cqi,12px)]">
              <div className="flex flex-row items-center justify-between gap-[clamp(4px,1cqi,8px)]">
                <div className="min-w-0">
                  <h3
                    data-preserve-size
                    className="font-display text-[clamp(9px,1.8cqi,16px)] font-bold text-[var(--color-ink)] inline-flex items-center gap-[clamp(4px,0.9cqi,8px)]"
                  >
                    <Film className="w-[clamp(10px,1.8cqi,16px)] h-[clamp(10px,1.8cqi,16px)] text-[var(--color-green-ink)] shrink-0" aria-hidden="true" />
                    <span>{isEn ? 'Short Livestock Video (Optional)' : 'فيديو قصير للحلال (اختياري)'}</span>
                  </h3>
                  <p
                    data-preserve-size
                    className="text-[clamp(6.8px,1.35cqi,12px)] text-[var(--color-muted)] mt-[clamp(1px,0.25cqi,2px)] leading-snug"
                  >
                    {isEn
                      ? `Attach one short video (max ${MAX_VIDEO_DURATION_SECONDS}s, 25 MB) to showcase livestock movement and health (MP4, WebM, MOV).`
                      : `مقطع فيديو واحد بحد أقصى ${MAX_VIDEO_DURATION_SECONDS} ثانية و 25 ميجابايت لإبراز حركة الحلال وصحته (MP4، WebM، MOV).`}
                  </p>
                </div>
              </div>

              <input
                ref={videoInputRef}
                id="add-video-input"
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    handleUploadVideoFile(e.target.files);
                    e.target.value = '';
                  }
                }}
              />

              {!uploadedVideo ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setVideoDragOver(true);
                  }}
                  onDragLeave={() => setVideoDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setVideoDragOver(false);
                    if (e.dataTransfer.files?.length) {
                      handleUploadVideoFile(e.dataTransfer.files);
                    }
                  }}
                  className={`rounded-[clamp(9px,1.8cqi,16px)] border border-dashed p-[clamp(8px,2.1cqi,20px)] transition-colors flex flex-row items-center justify-between gap-[clamp(6px,1.4cqi,12px)] ${
                    videoDragOver
                      ? 'border-[var(--color-green-ink)] bg-[var(--color-cream)]'
                      : 'border-[var(--color-border)] bg-[var(--color-cream)]/30'
                  }`}
                >
                  <div className="flex items-center gap-[clamp(6px,1.4cqi,12px)] min-w-0">
                    <div className="w-[clamp(24px,4.8cqi,44px)] h-[clamp(24px,4.8cqi,44px)] rounded-[clamp(6px,1.4cqi,12px)] bg-[var(--color-gold)]/20 text-[var(--color-ink)] flex items-center justify-center shrink-0">
                      {uploadingVideo ? (
                        <Loader2 className="w-[clamp(11px,2cqi,18px)] h-[clamp(11px,2cqi,18px)] animate-spin text-[var(--color-green-ink)]" aria-hidden="true" />
                      ) : (
                        <Video className="w-[clamp(11px,2cqi,18px)] h-[clamp(11px,2cqi,18px)] text-[var(--color-green-ink)]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="text-start min-w-0">
                      <p data-preserve-size className="text-[clamp(7.6px,1.55cqi,14px)] font-semibold text-[var(--color-ink)] truncate">
                        {uploadingVideo
                          ? isEn
                            ? 'Uploading and verifying video...'
                            : 'جاري رفع الفيديو والتحقق منه...'
                          : isEn
                          ? 'Attach a short video clip (optional)'
                          : 'إرفاق مقطع فيديو قصير (اختياري)'}
                      </p>
                      <p data-preserve-size className="text-[clamp(6.5px,1.25cqi,11px)] text-[var(--color-muted)] truncate">
                        {isEn
                          ? 'Supports MP4, WebM, MOV · Up to 25 MB'
                          : 'يدعم MP4 و WebM و MOV · حتى 25 ميجابايت'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-preserve-size
                    disabled={uploadingVideo}
                    onClick={() => videoInputRef.current?.click()}
                    className="min-h-[clamp(24px,4.8cqi,44px)] px-[clamp(8px,1.8cqi,16px)] py-[clamp(4px,0.9cqi,8px)] rounded-[clamp(6px,1.4cqi,12px)] border border-[var(--color-green-ink)] text-[var(--color-green-ink)] hover:bg-[var(--color-green)] hover:text-white text-[clamp(7px,1.4cqi,12px)] font-semibold inline-flex items-center gap-[clamp(3px,0.7cqi,6px)] cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
                  >
                    <Upload className="w-[clamp(9px,1.6cqi,14px)] h-[clamp(9px,1.6cqi,14px)]" aria-hidden="true" />
                    <span>
                      {uploadingVideo
                        ? isEn
                          ? 'Uploading...'
                          : 'جاري الرفع...'
                        : isEn
                        ? 'Choose Video'
                        : 'اختيار فيديو'}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="rounded-[clamp(9px,1.8cqi,16px)] border border-[var(--color-border)] bg-[var(--color-cream)]/40 overflow-hidden">
                  <div className="aspect-video max-h-72 w-full bg-black">
                    <video
                      src={uploadedVideo.url}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="px-[clamp(8px,1.8cqi,16px)] py-[clamp(6px,1.3cqi,12px)] flex flex-row items-center justify-between gap-[clamp(6px,1.4cqi,12px)] bg-[var(--color-surface)] border-t border-[var(--color-border)]">
                    <div className="text-[clamp(7px,1.4cqi,12px)] min-w-0">
                      <p data-preserve-size className="font-semibold text-[var(--color-ink)] truncate max-w-xs">
                        {uploadedVideo.originalName}
                      </p>
                      <p data-preserve-size className="text-[clamp(6.5px,1.25cqi,11px)] text-[var(--color-muted)] tabular-nums">
                        {isEn ? 'Size:' : 'الحجم:'} {formatFileSize(uploadedVideo.sizeBytes, isEn)}
                      </p>
                    </div>
                    <div className="flex flex-row flex-nowrap items-center gap-[clamp(4px,1cqi,8px)] shrink-0">
                      <button
                        type="button"
                        data-preserve-size
                        disabled={uploadingVideo}
                        onClick={() => videoInputRef.current?.click()}
                        className="min-h-[clamp(24px,4.8cqi,44px)] px-[clamp(7px,1.6cqi,14px)] py-[clamp(3px,0.7cqi,6px)] rounded-[clamp(6px,1.4cqi,12px)] border border-[var(--color-border)] hover:bg-[var(--color-cream)] text-[clamp(6.8px,1.35cqi,12px)] font-semibold text-[var(--color-ink)] cursor-pointer whitespace-nowrap"
                      >
                        {isEn ? 'Replace Video' : 'استبدال الفيديو'}
                      </button>
                      <button
                        type="button"
                        data-preserve-size
                        onClick={handleRemoveVideo}
                        className="min-h-[clamp(24px,4.8cqi,44px)] px-[clamp(7px,1.6cqi,14px)] py-[clamp(3px,0.7cqi,6px)] rounded-[clamp(6px,1.4cqi,12px)] border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40 text-[clamp(6.8px,1.35cqi,12px)] font-semibold text-red-700 dark:text-red-300 inline-flex items-center gap-[clamp(2.5px,0.5cqi,4px)] cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-[clamp(9px,1.6cqi,14px)] h-[clamp(9px,1.6cqi,14px)]" aria-hidden="true" />
                        <span>{isEn ? 'Remove Video' : 'إزالة الفيديو'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Commission Trust Pledge & Optional Featured Listing Request */}
          {!isAdmin && (requiresCommissionPledge || !editingListing?.isFeatured) && (
            <div className="bg-[var(--color-surface)] rounded-[clamp(9px,1.9cqi,16px)] border border-[var(--color-border)] p-[clamp(10px,2.6cqi,24px)] space-y-[clamp(7px,1.8cqi,16px)]">
              {requiresCommissionPledge && (
                <div className="rounded-[clamp(7px,1.4cqi,12px)] border border-[var(--color-green-ink)]/30 bg-[var(--color-cream)]/60 p-[clamp(7px,1.7cqi,16px)] space-y-[clamp(6px,1.3cqi,12px)]">
                  <div className="flex items-start gap-[clamp(5px,1.2cqi,10px)]">
                    <ShieldCheck
                      className="w-[clamp(12px,2cqi,18px)] h-[clamp(12px,2cqi,18px)] text-[var(--color-green-ink)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-[clamp(2px,0.45cqi,4px)] min-w-0">
                      <h3
                        data-preserve-size
                        className="font-display text-[clamp(8.5px,1.75cqi,16px)] font-bold text-[var(--color-ink)]"
                      >
                        إقرار الأمانة والتزام العمولة ({commissionSettings?.commissionRatePercent ?? 1}%)
                      </h3>
                      <p
                        data-preserve-size
                        className="text-[clamp(6.8px,1.35cqi,12px)] text-[var(--color-muted)] leading-snug sm:leading-relaxed"
                      >
                        {commissionEligibility?.isExempt
                          ? `${commissionEligibility.reasonLabel}. بعد انتهاء العرض التشجيعي، تطبق عمولة ${commissionSettings?.commissionRatePercent ?? 1}% فقط بعد إتمام البيع عبر المنصة.`
                          : `تُحسب عمولة الموقع بنسبة ${commissionSettings?.commissionRatePercent ?? 1}% من قيمة البيع الفعلية على البائع فقط بعد إتمام البيع عن طريق المنصة (مثلاً: 15 ر.س لكل 1,500 ر.س).`}
                      </p>
                    </div>
                  </div>

                  <label
                    htmlFor="add-commission-pledge"
                    data-preserve-size
                    className="flex items-start gap-[clamp(5px,1.2cqi,10px)] cursor-pointer select-none pt-[clamp(2px,0.5cqi,4px)]"
                  >
                    <input
                      id="add-commission-pledge"
                      type="checkbox"
                      checked={commissionPledgeAccepted}
                      onChange={(e) => {
                        setCommissionPledgeAccepted(e.target.checked);
                        if (error) setError('');
                      }}
                      className="mt-0.5 w-[clamp(12px,2.2cqi,20px)] h-[clamp(12px,2.2cqi,20px)] rounded border-[var(--color-border)] accent-[var(--color-green)] cursor-pointer shrink-0"
                    />
                    <span
                      data-preserve-size
                      className="text-[clamp(7.2px,1.5cqi,14px)] font-semibold text-[var(--color-ink)] leading-snug sm:leading-relaxed"
                    >
                      أتعهد وأقر أمام الله بأن عمولة الموقع البالغة{' '}
                      <span data-preserve-size className="text-[var(--color-green-ink)] font-bold">
                        {commissionSettings?.commissionRatePercent ?? 1}%
                      </span>{' '}
                      أمانة في ذمتي ألتزم بسدادها عند إتمام البيع عن طريق المنصة.
                    </span>
                  </label>
                </div>
              )}

              {!editingListing?.isFeatured && (
                <label
                  htmlFor="add-featured-request"
                  data-preserve-size
                  className={`block rounded-[clamp(7px,1.4cqi,12px)] border p-[clamp(7px,1.7cqi,16px)] cursor-pointer transition-colors ${
                    featuredRequested
                      ? 'border-[var(--color-border)] bg-[var(--color-gold-soft)]/35'
                      : 'border-[var(--color-border)] bg-[var(--color-cream)]/30 hover:bg-[var(--color-cream)]/55'
                  }`}
                >
                  <div className="flex items-start gap-[clamp(6px,1.4cqi,12px)]">
                    <input
                      id="add-featured-request"
                      type="checkbox"
                      checked={featuredRequested}
                      onChange={(e) => setFeaturedRequested(e.target.checked)}
                      className="mt-0.5 w-[clamp(12px,2.2cqi,20px)] h-[clamp(12px,2.2cqi,20px)] rounded border-[var(--color-border)] accent-[var(--color-green)] cursor-pointer shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-[clamp(2px,0.5cqi,4px)]">
                      <div className="flex flex-row items-center justify-between gap-[clamp(4px,1cqi,8px)]">
                        <span
                          data-preserve-size
                          className="font-display text-[clamp(7.5px,1.5cqi,14px)] font-bold text-[var(--color-ink)] inline-flex items-center gap-[clamp(3px,0.7cqi,6px)] min-w-0"
                        >
                          <Sparkles className="w-[clamp(9px,1.7cqi,15px)] h-[clamp(9px,1.7cqi,15px)] text-[var(--color-gold)] shrink-0" aria-hidden="true" />
                          <span data-preserve-size className="truncate">طلب تمييز وتثبيت الإعلان في الصفحة الرئيسية (اختياري)</span>
                        </span>
                        <span
                          data-preserve-size
                          className="px-[clamp(5px,1.2cqi,10px)] py-[clamp(1px,0.25cqi,2px)] rounded-[clamp(4px,0.9cqi,8px)] bg-[var(--color-surface)] border border-[var(--color-border)] text-[clamp(6.8px,1.35cqi,12px)] font-extrabold text-[var(--color-green-ink)] tabular-nums shrink-0 whitespace-nowrap"
                        >
                          {formatPriceSar(commissionSettings?.featuredWeeklyPriceSar ?? 35)} / أسبوع
                        </span>
                      </div>
                      <p
                        data-preserve-size
                        className="text-[clamp(6.8px,1.35cqi,12px)] text-[var(--color-muted)] leading-snug sm:leading-relaxed"
                      >
                        يُبرز إعلانك في مقدمة النتائج ويزيد فرص البيع السريع. يُنشأ سجل رسوم التمييز لتأكيد التحويل من لوحة حسابي.
                      </p>
                    </div>
                  </div>
                </label>
              )}
            </div>
          )}

          {/* Action Footer Bar — identical horizontal row on mobile & desktop */}
          <div className="bg-[var(--color-surface)] rounded-[clamp(9px,1.9cqi,16px)] border border-[var(--color-border)] p-[clamp(8px,2.1cqi,20px)] flex flex-row items-center justify-between gap-[clamp(6px,1.8cqi,16px)]">
            <div className="text-[clamp(6.5px,1.35cqi,12px)] text-[var(--color-muted)] tabular-nums space-y-[clamp(1px,0.25cqi,2px)] min-w-0">
              <p data-preserve-size className="font-semibold text-[var(--color-ink)] truncate">
                {isEn
                  ? `Herd Total: ${formatPriceSar(herdSummary.totalAskingValue)} (${herdSummary.quantity} head)`
                  : `إجمالي القطيع: ${formatPriceSar(herdSummary.totalAskingValue)} (${herdSummary.quantity} رأس)`}
              </p>
              <p data-preserve-size className="truncate">
                {isEn
                  ? `Photos attached: ${selectedImages.length} / ${MAX_IMAGES}${uploadedVideo ? ' · Video attached' : ''}`
                  : `الصور المرفقة: ${selectedImages.length} / ${MAX_IMAGES}${uploadedVideo ? ' · فيديو مرفق' : ''}`}
              </p>
            </div>

            <div className="flex flex-row flex-nowrap items-center justify-end gap-[clamp(4px,1.1cqi,10px)] shrink-0">
              <button
                type="button"
                data-preserve-size
                onClick={handleRequestCancel}
                disabled={submitting}
                className="min-h-[clamp(24px,4.8cqi,44px)] px-[clamp(7px,2.1cqi,20px)] py-[clamp(4px,1.1cqi,10px)] rounded-[clamp(6px,1.4cqi,12px)] border border-[var(--color-border)] text-[clamp(7px,1.5cqi,14px)] font-medium text-[var(--color-muted)] hover:bg-[var(--color-cream)] cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              {(!isEditing || editingListing?.status === 'Draft') && !isAdmin && (
                <button
                  type="button"
                  data-preserve-size
                  disabled={submitting || isUploadingAny}
                  onClick={() => submitListingForm('Draft')}
                  className="min-h-[clamp(24px,4.8cqi,44px)] px-[clamp(7px,2.1cqi,20px)] py-[clamp(4px,1.1cqi,10px)] rounded-[clamp(6px,1.4cqi,12px)] border border-[var(--color-green-ink)] text-[var(--color-green-ink)] hover:bg-[var(--color-cream)] text-[clamp(7px,1.5cqi,14px)] font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {isEn ? 'Save as Draft' : 'حفظ كمسودة'}
                </button>
              )}
              <button
                type="submit"
                data-preserve-size
                disabled={submitting || isUploadingAny}
                className="min-h-[clamp(24px,4.8cqi,44px)] px-[clamp(8px,2.5cqi,24px)] py-[clamp(4px,1.1cqi,10px)] rounded-[clamp(6px,1.4cqi,12px)] bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[clamp(7px,1.5cqi,14px)] font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {isUploadingAny
                  ? isEn
                    ? 'Uploading media...'
                    : 'جاري رفع الوسائط...'
                  : submitting
                  ? isEn
                    ? 'Saving...'
                    : 'جاري الحفظ...'
                  : isEditing
                  ? editingListing?.status === 'Rejected' ||
                    editingListing?.status === 'Draft' ||
                    editingListing?.status === 'Expired'
                    ? isEn
                      ? 'Save & Resubmit for Review'
                      : 'حفظ وإعادة الإرسال للمراجعة'
                    : isEn
                    ? 'Save Changes'
                    : 'حفظ التعديلات'
                  : isAdmin
                  ? isEn
                    ? 'Publish Directly'
                    : 'نشر الإعلان مباشرة'
                  : isEn
                  ? 'Submit for Review & Publish'
                  : 'إرسال للمراجعة والنشر'}
              </button>
            </div>
          </div>
        </form>

        <Modal
          open={leaveModalOpen}
          onClose={handleKeepEditing}
          title="تأكيد مغادرة النموذج"
          subtitle="توجد تغييرات أو وسائط غير محفوظة في نموذج الإعلان"
          size="md"
        >
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-ink)] leading-relaxed">
              {isEditing
                ? 'لديك تعديلات غير محفوظة على هذا الإعلان. عند المغادرة دون حفظ سيتم تجاهل التعديلات وإزالة أي ملفات مؤقتة رُفعت في هذه الجلسة فقط، مع بقاء صور وفيديو الإعلان المحفوظ كما هي.'
                : 'لديك بيانات أو وسائط غير محفوظة في مسودة الإعلان. عند المغادرة الآن سيتم تجاهلها وإزالة الملفات المؤقتة غير المحفوظة.'}
            </p>
            <div className="flex flex-row flex-nowrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleKeepEditing}
                className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-cream)] text-xs sm:text-sm font-semibold text-[var(--color-ink)] cursor-pointer whitespace-nowrap"
              >
                البقاء في النموذج
              </button>
              <button
                type="button"
                onClick={handleConfirmDiscard}
                className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                تجاهل التغييرات والمغادرة
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </section>
  );
}


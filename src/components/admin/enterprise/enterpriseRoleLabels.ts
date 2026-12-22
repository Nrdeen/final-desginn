/** Display labels for enterprise staff roles (AR/EN). */
export const ENTERPRISE_ROLE_LABELS: Record<string, { ar: string; en: string }> = {
  owner: { ar: 'مالك المنصة', en: 'Platform owner' },
  super_admin: { ar: 'مشرف أعلى (مالك)', en: 'Super admin (owner)' },
  general_admin: { ar: 'مشرف عام', en: 'General admin' },
  listing_moderator: { ar: 'مراقب إعلانات', en: 'Listing moderator' },
  user_management: { ar: 'إدارة مستخدمين', en: 'User management' },
  breeder_verification: { ar: 'توثيق مربين', en: 'Breeder verification' },
  finance: { ar: 'مالية', en: 'Finance' },
  finance_reviewer: { ar: 'مراجع مالي', en: 'Finance reviewer' },
  support: { ar: 'دعم', en: 'Support' },
  security_audit: { ar: 'تدقيق أمني', en: 'Security audit' },
  content_catalog: { ar: 'كتالوج محتوى', en: 'Content catalog' },
  content_manager: { ar: 'مدير محتوى', en: 'Content manager' },
  read_only_analyst: { ar: 'محلل قراءة فقط', en: 'Read-only analyst' },
};

export function roleLabel(id: string, isEn: boolean): string {
  const row = ENTERPRISE_ROLE_LABELS[id];
  if (row) return isEn ? row.en : row.ar;
  const cleaned = id.replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return isEn ? 'Staff member' : 'مشرف';
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function staffStatusLabel(status: string, isEn: boolean): string {
  switch (status) {
    case 'active':
      return isEn ? 'Active' : 'نشط';
    case 'suspended':
      return isEn ? 'Suspended' : 'معلّق';
    case 'invited':
    case 'pending':
      return isEn ? 'Pending' : 'قيد الانتظار';
    case 'disabled':
      return isEn ? 'Disabled' : 'معطّل';
    default:
      return isEn ? status : 'مسجّل';
  }
}
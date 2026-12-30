export const NOTICE_CATEGORIES = [
  'Academic',
  'Examination',
  'Events',
  'Holidays',
  'Department',
  'General',
];

export const DEPARTMENTS = [
  'All Departments',
  'CSE',
  'IT',
  'ECE',
  'EEE',
  'MECH',
  'CIVIL',
  'AI&DS',
  'MBA',
];

export const STUDENT_DEPARTMENTS = DEPARTMENTS.filter((d) => d !== 'All Departments');
export const NOTICE_PRIORITIES = ['Normal', 'Important', 'Urgent'];
export const NOTICE_STATUSES = ['Published', 'Draft'];

export function toLocalDateTimeInput(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export function formatDisplayDate(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDisplayDateTime(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getLifecycleState(notice) {
  if (!notice) return 'Draft';
  if (notice.lifecycleState) return notice.lifecycleState;
  if (notice.status === 'Draft') return 'Draft';
  const now = new Date();
  if (new Date(notice.publishAt) > now) return 'Scheduled';
  if (new Date(notice.expiresAt) <= now) return 'Expired';
  return 'Active';
}

export function formatRelativeTime(dateValue) {
  const ts = new Date(dateValue).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return formatDisplayDate(dateValue);
}

export const CATEGORY_META = {
  Academic: { tone: 'academic', label: 'Academic' },
  Examination: { tone: 'examination', label: 'Examination' },
  Events: { tone: 'events', label: 'Events' },
  Holidays: { tone: 'holidays', label: 'Holidays' },
  Department: { tone: 'department', label: 'Department' },
  General: { tone: 'general', label: 'General' },
};

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

export function evaluatePassword(password) {
  const value = String(password || '');
  const checks = [
    { label: 'At least 8 characters', passed: value.length >= 8 },
    { label: 'One uppercase letter (A-Z)', passed: /[A-Z]/.test(value) },
    { label: 'One lowercase letter (a-z)', passed: /[a-z]/.test(value) },
    { label: 'One number (0-9)', passed: /\d/.test(value) },
    { label: 'One special character (!@#$)', passed: /[^A-Za-z0-9]/.test(value) },
  ];
  const score = checks.filter((c) => c.passed).length;
  let strengthLabel = 'Too weak';
  let color = '#dc2626';
  if (score >= 5) {
    strengthLabel = 'Strong';
    color = '#059669';
  } else if (score >= 4) {
    strengthLabel = 'Good';
    color = '#0d9488';
  } else if (score >= 3) {
    strengthLabel = 'Fair';
    color = '#d97706';
  }
  return { checks, score, strengthLabel, color, percent: (score / checks.length) * 100 };
}

export function validateRegistration({ name, email, password, confirmPassword }) {
  const errors = {};
  if (!String(name || '').trim() || String(name).trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  }
  if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }
  const pw = evaluatePassword(password);
  const missingBasic = pw.checks.slice(0, 4).filter((c) => !c.passed).map((c) => c.label.toLowerCase());
  if (missingBasic.length > 0) {
    errors.password = `Password must include ${missingBasic.join(', ')}.`;
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export function validateLabItemForm(form) {
  const errors = {};
  const title = String(form.title || '').trim();
  const description = String(form.description || '').trim();

  if (title.length < 3) errors.title = 'Title must be at least 3 characters.';
  if (title.length > 120) errors.title = 'Title cannot exceed 120 characters.';
  if (description.length < 5) errors.description = 'Description must be at least 5 characters.';
  if (!form.category) errors.category = 'Select a category.';
  return errors;
}

export function decodeJwtPayload(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

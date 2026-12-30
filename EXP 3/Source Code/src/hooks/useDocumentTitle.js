import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    const base = 'Digital Notice Board System';
    document.title = title ? `${title} | ${base}` : base;
  }, [title]);
}

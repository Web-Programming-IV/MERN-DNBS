import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    const base = 'DNBS · Hindustan Institute of Technology';
    document.title = title ? `${title} | ${base}` : base;
  }, [title]);
}

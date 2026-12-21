import { useEffect } from 'react';

export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | PHONEStore` : 'PHONEStore - Điện thoại chính hãng';
  }, [title]);
}

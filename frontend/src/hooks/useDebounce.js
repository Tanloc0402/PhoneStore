import { useEffect, useState } from 'react';

/** Tra ve gia tri sau khi nguoi dung ngung go `delay` ms (dung cho o tim kiem). */
export default function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

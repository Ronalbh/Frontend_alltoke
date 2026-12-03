import { useState } from 'react';

/* Fuerza re-render tras mutar la "base de datos" simulada */
export function useRefresh() {
  const [n, setN] = useState(0);
  return [n, () => setN((x) => x + 1)];
}

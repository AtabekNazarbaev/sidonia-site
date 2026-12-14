import { useEffect, useState } from "react";
import { api, type Catalog } from "./api";

let cache: Catalog | null = null;

export function useCatalog() {
  const [data, setData] = useState<Catalog | null>(cache);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (cache) return;
    api.get<Catalog>("/catalog").then((c) => { cache = c; setData(c); }).catch(() => setError(true));
  }, []);
  return { data, error };
}

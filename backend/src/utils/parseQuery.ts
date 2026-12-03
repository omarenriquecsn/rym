import type { ListProductsQuery } from "../interfaces/filter.interface";

function parseOptionalInt(raw: string | undefined): number | undefined {
  if (raw === undefined || raw === "") return undefined;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : undefined;
}

export function parseListProductsQuery(query: Record<string, unknown>): ListProductsQuery {
  const q = query as Record<string, string | string[] | undefined>;
  const first = (key: string): string | undefined => {
    const v = q[key];
    if (Array.isArray(v)) return v[0];
    return v;
  };

  return {
    search: first("search"),
    category: first("category"),
    stockMin: parseOptionalInt(first("stockMin")),
    stockMax: parseOptionalInt(first("stockMax")),
    page: parseOptionalInt(first("page")),
    pageSize: parseOptionalInt(first("pageSize")),
  };
}

export type DataStatus = "loading" | "success" | "partial" | "no_data" | "unavailable" | "error";

export interface DataSection<T> {
  status: DataStatus;
  data: T | null;
  source: string[];
  fetchedAt: string | null;
  geographicLevel?: string;
  period?: string;
  error?: string;
  note?: string;
}

export function section<T>(input: Omit<DataSection<T>, "fetchedAt"> & { fetchedAt?: string | null }): DataSection<T> {
  return { ...input, fetchedAt: input.fetchedAt ?? new Date().toISOString() };
}

export function unavailable<T>(source: string, note: string): DataSection<T> {
  return section<T>({ status: "unavailable", data: null, source: [source], note, fetchedAt: null });
}

export function noData<T>(source: string, note: string, geographicLevel?: string): DataSection<T> {
  return section<T>({ status: "no_data", data: null, source: [source], note, geographicLevel });
}

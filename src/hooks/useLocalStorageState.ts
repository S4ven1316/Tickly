import { useEffect, useState } from "react";

type InitialValue<T> = T | (() => T);

function readValue<T>(
  key: string,
  initialValue: InitialValue<T>,
  parseRaw?: (raw: string) => T,
): T {
  const raw = localStorage.getItem(key);
  if (raw === null) {
    return typeof initialValue === "function"
      ? (initialValue as () => T)()
      : initialValue;
  }

  if (parseRaw) return parseRaw(raw);

  try {
    return JSON.parse(raw) as T;
  } catch {
    return raw as T;
  }
}

function serializeValue<T>(value: T): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

export function useLocalStorageState<T>(
  key: string,
  initialValue: InitialValue<T>,
  parseRaw?: (raw: string) => T,
) {
  const [value, setValue] = useState<T>(() =>
    readValue(key, initialValue, parseRaw),
  );

  useEffect(() => {
    localStorage.setItem(key, serializeValue(value));
  }, [key, value]);

  return [value, setValue] as const;
}

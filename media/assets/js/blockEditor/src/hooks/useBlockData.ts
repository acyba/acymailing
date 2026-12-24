import { useCallback, useState } from 'react';
import { z } from 'zod';

/**
 * `data` is required to capture the current value when building setProps/setStyle
 * patches. Panels that don't follow the props/style shape (e.g. EmailLayout)
 * can omit it and rely on `updateData` only.
 */
export default function useBlockData<T>(
  schema: z.ZodType<T>,
  setData: (v: T) => void,
  data?: T,
) {
  const [errors, setErrors] = useState<z.ZodError | null>(null);

  const updateData = useCallback((d: unknown) => {
    const res = schema.safeParse(d);
    if (res.success) {
      setData(res.data);
      setErrors(null);
    } else {
      setErrors(res.error);
    }
  }, [schema, setData]);

  // Patch is loosely typed so RadioGroupInput-style callbacks (widened strings)
  // compose naturally — Zod re-validates at runtime via `updateData`.
  const setProps = useCallback(
    (patch: Record<string, unknown>) => {
      if (!data) return;
      const currentProps = ((data as { props?: unknown }).props ?? {}) as object;
      updateData({ ...data, props: { ...currentProps, ...patch } } as T);
    },
    [data, updateData],
  );

  const setStyle = useCallback(
    (style: unknown) => {
      if (!data) return;
      updateData({ ...data, style } as T);
    },
    [data, updateData],
  );

  const patchStyle = useCallback(
    (patch: Record<string, unknown>) => {
      if (!data) return;
      const currentStyle = ((data as { style?: unknown }).style ?? {}) as object;
      updateData({ ...data, style: { ...currentStyle, ...patch } } as T);
    },
    [data, updateData],
  );

  return { errors, updateData, setProps, setStyle, patchStyle };
}

export const includes = <T>(values: readonly T[], value: unknown): value is T =>
    (values as readonly unknown[]).includes(value);

export const nonEmptyString = (value: unknown): string | null =>
    typeof value === 'string' && value ? value : null;

export const dataAttrs = (values: Record<string, string>): Record<string, string> =>
    Object.fromEntries(Object.entries(values).map(([name, value]) => [`data-${name}`, value]));

export type AttrGetter = (name: string) => string | number | null | undefined;

export function valuesOtherThan<T extends object>(
    model: T,
    defaults: Readonly<T>,
): Record<string, string> {
    const values: Record<string, string> = {};
    for (const name of Object.keys(defaults) as (keyof T & string)[]) {
        const value = model[name];
        if (value !== null && value !== defaults[name]) values[name] = String(value);
    }
    return values;
}

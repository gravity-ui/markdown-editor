type ImageDimension = string | number | null;
type ImageDimensions = {width?: ImageDimension; height?: ImageDimension};

export function formatImageDimensions(dimensions: ImageDimensions): string {
    const attributes: string[] = [];
    for (const name of ['width', 'height'] as const) {
        const value = normalizeImageDimension(dimensions[name]);
        if (value) attributes.push(`${name}="${value}"`);
    }

    return attributes.length ? `{${attributes.join(' ')}}` : '';
}

export function normalizeImageDimension(value: ImageDimension | undefined): string {
    const text = String(value ?? '').trim();
    const unit = text.match(/[a-z]+$|%$/i)?.[0] ?? '';
    const amount = text.slice(0, text.length - unit.length).trimEnd();
    const number = Number(amount);

    // Number also accepts empty strings and hex literals, which are not CSS sizes.
    if (!/^[+\d.e-]*\d$/i.test(amount) || !Number.isFinite(number) || number < 0) return '';
    return amount + unit;
}

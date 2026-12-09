import isNumber from 'is-number';

type ImageDimension = string | number | null;
type ImageDimensions = {width?: ImageDimension; height?: ImageDimension};

export function formatImageDimensions(dimensions: ImageDimensions): string {
    const attributes: string[] = [];
    for (const name of ['width', 'height'] as const) {
        const value = String(dimensions[name] ?? '').trim();
        const unit = value.endsWith('%') ? '%' : '';
        const amount = unit ? value.slice(0, -1).trimEnd() : value;
        if (isNumber(amount)) attributes.push(`${name}="${amount}${unit}"`);
    }

    return attributes.length ? `{${attributes.join(' ')}}` : '';
}

const tooltipDelays = {
    Open: 250,
    Close: 150,
} as const;

const delayLookup = {
    ...tooltipDelays,
    [tooltipDelays.Open]: 'Open',
    [tooltipDelays.Close]: 'Close',
} as const;

export const ToolbarTooltipDelay: typeof delayLookup & Readonly<Record<number, string>> =
    delayLookup;

export type ToolbarTooltipDelay = (typeof tooltipDelays)[keyof typeof tooltipDelays];

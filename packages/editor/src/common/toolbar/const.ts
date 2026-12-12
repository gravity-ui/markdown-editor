const tooltipDelays = {
    Open: 250,
    Close: 150,
} as const;

export const ToolbarTooltipDelay = {
    ...tooltipDelays,
    [tooltipDelays.Open]: 'Open',
    [tooltipDelays.Close]: 'Close',
} as const;

export type ToolbarTooltipDelay = (typeof tooltipDelays)[keyof typeof tooltipDelays];

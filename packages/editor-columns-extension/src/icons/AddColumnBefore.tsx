import type {SVGProps} from 'react';

export const AddColumnBefore = (props: SVGProps<SVGSVGElement>) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width={16}
        height={16}
        fill="none"
        viewBox="0 0 16 16"
        {...props}
    >
        <path
            fill="currentColor"
            d="M13 1C14.1046 1 15 1.89543 15 3V13C15 14.1046 14.1046 15 13 15H10C8.89543 15 8 14.1046 8 13V3C8 1.89543 8.89543 1 10 1H13ZM10 2.5C9.72386 2.5 9.5 2.72386 9.5 3V13C9.5 13.4142 9.72386 13.75 10 13.75H13C13.2761 13.75 13.5 13.4142 13.5 13V3C13.5 2.72386 13.2761 2.5 13 2.5H10ZM4.5 7.25H6.5V8.75H4.5V10.75H3V8.75H1V7.25H3V5.25H4.5V7.25Z"
        />
    </svg>
);

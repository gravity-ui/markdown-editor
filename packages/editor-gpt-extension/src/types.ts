import type {ReactElement} from 'react';

import type {AlertProps} from '@gravity-ui/uikit';

export type PromptPreset<PromptData extends unknown = unknown> = {
    display: string;
    key: string;
    data?: PromptData;
    hotKey?: string;
};

export type CommonAnswer = {
    rawText: string;
};

export type GptRequestData<PromptData extends unknown = unknown> = {
    markup: string;
    customPrompt?: string;
    promptData?: PromptData;
};

type ApplyResult = (markup: string) => void;

type GptAlertProps = {
    /** Whether to show the alert. Required when configuring the alert. */
    showedGptAlert: boolean;
    /** Called when the alert is dismissed. No callback by default. */
    onCloseGptAlert?: () => void;
    /** Alert text. Defaults to the localized hint about selecting text. */
    message?: string;
    /** Alert theme. Defaults to info. */
    theme?: AlertProps['theme'];
    /** Extra class on the alert. Empty by default. */
    className?: string;
};

type GptSharedProps<
    AnswerData extends CommonAnswer = CommonAnswer,
    PromptData extends unknown = unknown,
> = {
    /** Renders the answer preview. Required. */
    answerRender: (data: AnswerData) => ReactElement;
    /** Prompts available for selected text. Defaults to an empty list. */
    promptPresets?: PromptPreset<PromptData>[];
    /** Hides presets for an empty selection. Defaults to false. */
    disablePromptPresets?: boolean;
    /** Placeholder for a prompt with selected text. Empty by default. */
    customPromptPlaceholder?: string;
    /** Placeholder for a prompt with no selected text. Empty by default. */
    disabledPromptPlaceholder?: string;
    /** Sends a custom prompt. Omit to disable custom prompts. */
    onCustomPromptApply?: (data: GptRequestData<PromptData>) => Promise<AnswerData | undefined>;
    /** Requests an answer for a preset. Without a handler, selecting a preset sends no request. */
    onPromptPresetClick?: (data: GptRequestData<PromptData>) => Promise<AnswerData | undefined>;
    /** Repeats the last request. Omit to hide the retry button after a request. */
    onTryAgain?: (data: GptRequestData<PromptData>) => Promise<AnswerData | undefined>;
    /** Handles positive feedback. Omit both feedback handlers to hide feedback controls. */
    onLike?: (data: GptRequestData<PromptData>) => Promise<void>;
    /** Handles negative feedback. Omit both feedback handlers to hide feedback controls. */
    onDislike?: (data: GptRequestData<PromptData>) => Promise<void>;
    /** Called when the dialog is dismissed. No callback by default. */
    onClose?: () => void;
    /** Receives the request result, or undefined on failure or reset. No callback by default. */
    onUpdate?: (value: AnswerData | undefined) => void;
    /** Configures the alert for an empty selection. Hidden by default. */
    gptAlertProps?: GptAlertProps;
};

export type GptDialogProps<
    AnswerData extends CommonAnswer = CommonAnswer,
    PromptData extends unknown = unknown,
> = GptSharedProps<AnswerData, PromptData> & {
    markup: string;
    onApplyResult: ApplyResult;
};

export type GptWidgetOptions<
    AnswerData extends CommonAnswer = CommonAnswer,
    PromptData extends unknown = unknown,
> = Omit<GptSharedProps<AnswerData, PromptData>, 'disablePromptPresets'> & {
    /** Called after the editor applies the answer. No callback by default. */
    onApplyResult?: ApplyResult;
};

export type PresetListProps<
    AnswerData extends CommonAnswer = CommonAnswer,
    PromptData extends unknown = unknown,
> = Pick<GptSharedProps<AnswerData, PromptData>, 'disablePromptPresets' | 'promptPresets'> & {
    onPresetClick: (data?: PromptData) => void;
};

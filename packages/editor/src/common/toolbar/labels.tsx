import type {ComponentType, ReactNode} from 'react';

const labelRenderer = Symbol.for('@gravity-ui/markdown-editor/toolbar-label');

type Translator<Key extends string> = (key: Key) => string;

type ToolbarKeyset<Key extends string> = Translator<Key> & {
    Translation: ComponentType<{children: (props: {t: Translator<Key>}) => ReactNode}>;
};

export function toolbarLabel<Key extends string>(
    keyset: ToolbarKeyset<Key>,
    key: NoInfer<Key> | ((t: Translator<NoInfer<Key>>) => string),
): (() => string) & {translate: (t: Translator<Key>) => string} {
    const translate = (t: Translator<Key>) => (typeof key === 'function' ? key(t) : t(key));
    return Object.assign(() => translate(keyset), {
        translate,
        [labelRenderer]: (children: (text: string) => ReactNode) => (
            <keyset.Translation>{({t}) => children(translate(t))}</keyset.Translation>
        ),
    });
}

type Label = string | (() => string);

export function renderToolbarLabel<T extends string | boolean | undefined>(
    label: T | (() => string),
    children: (value: T | string) => ReactNode,
): ReactNode {
    if (typeof label !== 'function') return children(label);
    if (labelRenderer in label && typeof label[labelRenderer] === 'function') {
        return label[labelRenderer](children);
    }
    return children(label());
}

type ToolbarText = {title: Label; hint?: Label; hintWhenDisabled?: boolean | Label};

export function ToolbarLabels({
    item,
    children,
}: {
    item: ToolbarText;
    children: (text: {
        title: string;
        hint: string | undefined;
        hintWhenDisabled: boolean | string | undefined;
    }) => ReactNode;
}) {
    return renderToolbarLabel(item.title, (title) =>
        renderToolbarLabel(item.hint, (hint) =>
            renderToolbarLabel(item.hintWhenDisabled, (hintWhenDisabled) =>
                children({title, hint, hintWhenDisabled}),
            ),
        ),
    );
}

import type {ComponentType, ReactNode} from 'react';

type Translator<Key extends string> = (key: Key) => string;

type ToolbarKeyset<Key extends string> = Translator<Key> & {
    Translation: ComponentType<{children: (props: {t: Translator<Key>}) => ReactNode}>;
};

export function toolbarLabel<Key extends string>(
    keyset: ToolbarKeyset<Key>,
    key: NoInfer<Key> | ((t: Translator<NoInfer<Key>>) => string),
) {
    const translate = (t: Translator<Key>) => (typeof key === 'function' ? key(t) : t(key));
    return Object.assign(() => translate(keyset), {
        translate,
        renderLabel: (children: (text: string) => ReactNode) => (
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
    if ('renderLabel' in label && typeof label.renderLabel === 'function') {
        return label.renderLabel(children);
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

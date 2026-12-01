import {useLayoutEffect, useState} from 'react';

import {useUpdate} from 'react-use';

import type {Receiver} from 'src/utils/event-emitter';

import type {EditorEventMap} from './events';

/** @internal */
export function useStandaloneEditorView(
    binding: Receiver<Pick<EditorEventMap, 'rerender'>> & {attachView(): () => void},
) {
    const [mounted, setMounted] = useState<typeof binding | null>(null);
    const rerender = useUpdate();

    useLayoutEffect(() => {
        const detach = binding.attachView();
        setMounted(binding);
        binding.on('rerender', rerender);
        return () => {
            binding.off('rerender', rerender);
            detach();
        };
    }, [binding, rerender]);

    return mounted === binding;
}

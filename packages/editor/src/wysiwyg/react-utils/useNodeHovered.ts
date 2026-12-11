import {useEffect} from 'react';

import {useBooleanState} from 'src/common/react-utils/hooks';

export const useNodeHovered = (nodeRef: React.RefObject<HTMLElement>) => {
    const [nodeHovered, setNodeHovered, unsetNodeHovered] = useBooleanState(false);

    useEffect(() => {
        const {current: anchor} = nodeRef;
        anchor?.addEventListener('mouseenter', setNodeHovered);
        anchor?.addEventListener('mouseleave', unsetNodeHovered);

        return () => {
            anchor?.removeEventListener('mouseenter', setNodeHovered);
            anchor?.removeEventListener('mouseleave', unsetNodeHovered);
        };
        // https://github.com/facebook/react/issues/23392#issuecomment-1055610198
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [nodeRef.current, setNodeHovered, unsetNodeHovered]);

    return nodeHovered;
};

import {type ReactNode, useState} from 'react';

import {ChevronDown, ChevronUp} from '@gravity-ui/icons';
import {Button, Icon, Text, useUniqId} from '@gravity-ui/uikit';

import {cnBannerSettings} from '../../../../../components/settings';

export function SettingsSection({title, children}: {title: string; children: ReactNode}) {
    const [expanded, setExpanded] = useState(true);
    const contentId = useUniqId();
    const handleToggle = () => setExpanded(!expanded);
    return (
        <div className={cnBannerSettings('section')}>
            <div className={cnBannerSettings('title')}>
                <Text variant="subheader-2">{title}</Text>
                <Button
                    view="flat-secondary"
                    size="m"
                    aria-label={title}
                    aria-expanded={expanded}
                    aria-controls={contentId}
                    onClick={handleToggle}
                >
                    <Icon data={expanded ? ChevronUp : ChevronDown} size={16} />
                </Button>
            </div>
            <div className={cnBannerSettings('fields', {hidden: !expanded})} id={contentId}>
                {children}
            </div>
        </div>
    );
}

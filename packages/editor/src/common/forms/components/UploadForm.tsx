import {type ReactNode, useLayoutEffect, useState} from 'react';

import {Tab, TabList, TabPanel, TabProvider} from '@gravity-ui/uikit';

import {i18n} from 'src/i18n/forms';

import {type ClassNameProps, cn} from '../../utils/classname';
import {Form} from '../base/Form';

const b = cn('form');

type UploadFormProps = ClassNameProps & {
    attach: ReactNode;
    link: ReactNode;
};

export function UploadForm({className, attach, link}: UploadFormProps) {
    const {t} = i18n.useTranslation();
    const hasAttach = Boolean(attach);
    const [tabId, setTabId] = useState(hasAttach ? 'attach' : 'link');

    useLayoutEffect(() => {
        if (!hasAttach) setTabId('link');
    }, [hasAttach]);

    return (
        <Form className={className}>
            {hasAttach ? (
                <TabProvider value={tabId} onUpdate={setTabId}>
                    <TabList>
                        <Tab value="attach">{t('common_tab_attach')}</Tab>
                        <Tab value="link">{t('common_tab_link')}</Tab>
                    </TabList>
                    <TabPanel value="attach" className={b('tab-panel')}>
                        {tabId === 'attach' && attach}
                    </TabPanel>
                    <TabPanel value="link" className={b('tab-panel')}>
                        {tabId === 'link' && link}
                    </TabPanel>
                </TabProvider>
            ) : (
                link
            )}
        </Form>
    );
}

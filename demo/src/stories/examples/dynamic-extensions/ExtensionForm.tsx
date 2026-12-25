import {useState} from 'react';

import {Alert, Button, SegmentedRadioGroup, Text, TextArea, TextInput} from '@gravity-ui/uikit';

import wysiwygCode from '../../../../tests/visual-tests/public/assets/callout-extension.js?raw';
import pluginCode from '../../../../tests/visual-tests/public/assets/callout-plugin.js?raw';

import type {DynamicExtension} from './loadExtension';

type ExtensionFormProps = {
    connected: boolean;
    loading: boolean;
    error?: Error;
    onConnect: (form: FormData) => void;
    onDisconnect: () => void;
};

export function ExtensionForm({
    connected,
    loading,
    error,
    onConnect,
    onDisconnect,
}: ExtensionFormProps) {
    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        onConnect(new FormData(event.currentTarget));
    };

    return (
        <form onSubmit={handleSubmit} style={{display: 'grid', gap: 16, width: '100%'}}>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16}}>
                <ModuleField
                    name="plugin"
                    title="markdown-it plugin"
                    code={pluginCode}
                    link="assets/callout-plugin.js"
                />
                <ModuleField
                    name="wysiwyg"
                    title="WYSIWYG extension"
                    code={wysiwygCode}
                    link="assets/callout-extension.js"
                />
            </div>
            <div style={{display: 'flex', gap: 8}}>
                <Button type="submit" view="action" loading={loading}>
                    Connect
                </Button>
                <Button disabled={!connected || loading} onClick={onDisconnect}>
                    Disconnect
                </Button>
            </div>
            {error && (
                <Alert
                    theme="danger"
                    title="The extension is not connected"
                    message={error.message}
                />
            )}
        </form>
    );
}

type ModuleFieldProps = {
    name: keyof DynamicExtension;
    title: string;
    code: string;
    link: string;
};

function ModuleField({name, title, code, link}: ModuleFieldProps) {
    const [source, setSource] = useState<'code' | 'file' | 'link'>('code');
    const controlProps = {'aria-label': title, required: true};

    return (
        <div style={{display: 'grid', gap: 8, alignContent: 'start'}}>
            <Text variant="subheader-1">{title}</Text>
            <SegmentedRadioGroup
                name={`${name}-source`}
                value={source}
                onUpdate={setSource}
                options={[
                    {value: 'code', content: 'Code'},
                    {value: 'file', content: 'File'},
                    {value: 'link', content: 'Link'},
                ]}
            />
            {source === 'code' && (
                <TextArea name={name} defaultValue={code} rows={12} controlProps={controlProps} />
            )}
            {source === 'file' && (
                <input type="file" name={name} accept=".js,.mjs" {...controlProps} />
            )}
            {source === 'link' && (
                <TextInput
                    type="url"
                    name={name}
                    defaultValue={new URL(link, document.baseURI).href}
                    controlProps={controlProps}
                />
            )}
        </div>
    );
}

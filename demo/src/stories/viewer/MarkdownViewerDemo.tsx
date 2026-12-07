import {useMemo, useState} from 'react';

import {transform as foldingHeadings} from '@diplodoc/folding-headings-extension';
import '@diplodoc/folding-headings-extension/runtime';
import {transform as htmlBlock} from '@diplodoc/html-extension';
import {transform as latex} from '@diplodoc/latex-extension';
import {transform as mermaid} from '@diplodoc/mermaid-extension';
import {transform as pageConstructor} from '@diplodoc/page-constructor-extension/plugin/csr';
import transform, {type ConfiguredPlugin} from '@diplodoc/transform/browser';
import {type GalleryItemProps, GalleryProvider} from '@gravity-ui/components';
import {MarkdownViewer, cnYFM} from '@gravity-ui/markdown-viewer';
import {
    FilesGallery,
    type FilesGallerySource,
    HeadingAnchors,
    YfmCodeBlockActions,
} from '@gravity-ui/markdown-viewer/extensions';
import {YfmHtmlBlock} from '@gravity-ui/markdown-viewer-yfm-html-extension';
import {YfmLatex} from '@gravity-ui/markdown-viewer-yfm-latex-extension';
import {
    YfmMermaid,
    type YfmMermaidOptions,
} from '@gravity-ui/markdown-viewer-yfm-mermaid-extension';
import {YfmPageConstructor} from '@gravity-ui/markdown-viewer-yfm-page-constructor-extension';
import {Button, Flex, SegmentedRadioGroup, Text, sp} from '@gravity-ui/uikit';

import '../../defaults/preview-assets';
import {previewHighlighter, previewPreset} from '../../defaults/preview-options';
import useYfmHtmlBlockStyles from '../../hooks/useYfmHtmlBlockStyles';

import {cn} from './cn';
import {documents as defaultDocuments, galleryCustomFile} from './content';
import {Feedback} from './extensions/Feedback';
import {PreserveCutState} from './extensions/PreserveCutState';
import {TargetHelp} from './extensions/TargetHelp';
import {getHeadingHref, navigateToHeading} from './heading-links';

import './MarkdownViewerDemo.scss';
import '@diplodoc/folding-headings-extension/runtime/styles.css';

const plugins: ConfiguredPlugin[] = [
    {id: 'folding-headings', plugin: foldingHeadings({bundle: false})},
    {id: 'latex', plugin: (md) => md.use(latex({bundle: false, validate: false}), {output: ''})},
    {id: 'page-constructor', plugin: pageConstructor({bundle: false})},
    {id: 'mermaid', plugin: (md) => md.use(mermaid({bundle: false}), {output: ''})},
    {id: 'html', plugin: htmlBlock({bundle: false, sandbox: 'allow-same-origin'})},
];

interface MarkdownViewerDemoProps {
    documents?: readonly {label: string; source: string}[];
    showFeedbackToggle?: boolean;
    mermaidOptions?: YfmMermaidOptions;
}

export function MarkdownViewerDemo({
    documents = defaultDocuments,
    showFeedbackToggle = true,
    mermaidOptions,
}: MarkdownViewerDemoProps) {
    const [documentIndex, setDocumentIndex] = useState(0);
    const [showFeedback, setShowFeedback] = useState(true);
    const htmlBlockConfig = useYfmHtmlBlockStyles();
    const document = documents[documentIndex];
    const result = useMemo(
        () =>
            transform(document.source, {
                allowHTML: true,
                enableMarkdownAttrs: true,
                highlighter: previewHighlighter,
                pluginConfiguration: {
                    ...previewPreset,
                    options: {...previewPreset.options, code: {codeLineWrapping: true}},
                    plugins,
                },
            }).result,
        [document.source],
    );

    return (
        <GalleryProvider>
            <Flex className={cn(null, sp({p: 6}))} direction="column" gap="spacing-3">
                <Flex
                    className={cn('toolbar')}
                    alignItems="center"
                    justifyContent="space-between"
                    gap="spacing-4"
                >
                    <Text variant="subheader-2">MarkdownViewer</Text>
                    {documents.length > 1 && (
                        <SegmentedRadioGroup
                            aria-label="Document version"
                            value={String(documentIndex)}
                            onUpdate={(value) => setDocumentIndex(Number(value))}
                            options={documents.map(({label}, index) => ({
                                value: String(index),
                                content: label,
                            }))}
                        />
                    )}
                    {showFeedbackToggle && (
                        <Button
                            className={cn('feedback-toggle')}
                            onClick={() => setShowFeedback((value) => !value)}
                        >
                            {showFeedback ? 'Hide feedback' : 'Show feedback'}
                        </Button>
                    )}
                </Flex>
                <MarkdownViewer
                    html={result.html}
                    className={cnYFM(
                        {'no-list-reset': true, 'no-stripe-table': true},
                        cn('content', sp({p: 6})),
                    )}
                    qa="demo-markdown-viewer"
                    role="region"
                    aria-label="MarkdownViewer playground"
                >
                    <PreserveCutState />
                    <TargetHelp />
                    <HeadingAnchors getHref={getHeadingHref} onClick={navigateToHeading} />
                    <YfmCodeBlockActions />
                    <YfmLatex meta={result.meta} />
                    <YfmPageConstructor meta={result.meta} />
                    <YfmMermaid meta={result.meta} options={mermaidOptions} />
                    <YfmHtmlBlock meta={result.meta} config={htmlBlockConfig} />
                    <FilesGallery
                        getCopyUrl={getGalleryUrl}
                        getDownloadUrl={getGalleryUrl}
                        resolveCustomItem={resolveCustomFile}
                    />
                    {showFeedback && <Feedback />}
                </MarkdownViewer>
            </Flex>
        </GalleryProvider>
    );
}

function getGalleryUrl({url}: FilesGallerySource) {
    return url;
}

function resolveCustomFile({
    name,
    mimeType,
}: FilesGallerySource & {type: 'file'}): GalleryItemProps | undefined {
    if (mimeType !== galleryCustomFile.mimetype) return undefined;

    return {
        name,
        view: <Text className={sp({p: 6})}>{galleryCustomFile.preview}</Text>,
        thumbnail: <Text>MD</Text>,
    };
}

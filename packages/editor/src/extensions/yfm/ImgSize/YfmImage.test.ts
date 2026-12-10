import {DOMParser} from 'prosemirror-model';
import {builders} from 'prosemirror-test-builder';
import {describe, expect, it, onTestFinished} from 'vitest';

import {createMarkupChecker} from '../../../../tests/sameMarkup';
import {ExtensionsManager, WysiwygEditor} from '../../../core';
import {ReactRenderStorage} from '../../../modules/react-renderer';
import {BaseNode, BaseSchema} from '../../base';
import {ReactRendererExtension} from '../../behavior/ReactRenderer';

import {ImgSizeSpecs} from './ImgSizeSpecs';
import {ImgSizeAttr, imageNodeName} from './const';

import {ImgSize} from './index';

const {
    schema,
    markupParser: parser,
    serializer,
} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchema, {}).use(ImgSizeSpecs, {}),
}).buildDeps();

const {doc, p, img, img2, img3, img4} = builders<'doc' | 'p' | 'img' | 'img2' | 'img3' | 'img4'>(
    schema,
    {
        doc: {nodeType: BaseNode.Doc},
        p: {nodeType: BaseNode.Paragraph},
        img: {nodeType: imageNodeName, [ImgSizeAttr.Src]: 'img.png'},
        img2: {
            nodeType: imageNodeName,
            [ImgSizeAttr.Src]: 'img2.png',
            [ImgSizeAttr.Alt]: 'alt text',
            [ImgSizeAttr.Title]: 'title text',
        },
        img3: {
            nodeType: imageNodeName,
            [ImgSizeAttr.Src]: 'img3.png',
            [ImgSizeAttr.Height]: '100',
            [ImgSizeAttr.Width]: '200',
        },
        img4: {
            nodeType: imageNodeName,
            [ImgSizeAttr.Src]: 'img4.png',
            [ImgSizeAttr.Height]: '300',
            [ImgSizeAttr.Width]: '400',
            [ImgSizeAttr.Alt]: 'alt text 2',
            [ImgSizeAttr.Title]: 'title text 2',
        },
    },
);

const {same} = createMarkupChecker({parser, serializer});

describe('Image extension', () => {
    it('should preserve dimension units when adding an image', () => {
        const editor = new WysiwygEditor({
            initialContent: '',
            extensions: (builder) =>
                builder
                    .use(BaseSchema, {})
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(ImgSize, {}),
        });
        onTestFinished(() => editor.destroy());

        const attrs = {src: 'img.png', width: '25%', height: '2.5rem'};
        editor.actions.addImage.run(attrs);
        expect(editor.getValue()).toBe('![](img.png){width="25%" height="2.5rem"}');
    });

    it('should parse image', () => {
        same('![](img.png)', doc(p(img())));
    });

    it('should parse image with title and alt', () => {
        same('![alt text](img2.png "title text")', doc(p(img2())));
    });

    it('should parse image with size', () => {
        same('![](img3.png){width="200" height="100"}', doc(p(img3())));
    });

    it('should parse image with size, alt and title', () => {
        same('![alt text 2](img4.png "title text 2"){width="400" height="300"}', doc(p(img4())));
    });

    it.each([
        ['![alt](img.png "title" =200x100)', '![alt](img.png "title"){width="200" height="100"}'],
        ['![](img.png =50%x)', '![](img.png){width="50%"}'],
        ['![](img.png =x100)', '![](img.png){height="100"}'],
        [
            '![](img.png){width="2.5 rem" height="100px"}',
            '![](img.png){width="2.5rem" height="100px"}',
        ],
    ])('should preserve image dimensions across two saves for %s', (markup, expected) => {
        const saved = serializer.serialize(parser.parse(markup));
        expect(saved).toBe(expected);
        expect(serializer.serialize(parser.parse(saved))).toBe(expected);
    });

    it('should omit a nonnumeric width and quote a percentage height', () => {
        const markup = '![](img.png){width="calc(50% - 10px)" height=25%}';
        expect(serializer.serialize(parser.parse(markup))).toBe('![](img.png){height="25%"}');
    });

    it('should correctly parse width and height from HTML img element', () => {
        const dom = document.createElement('div');
        dom.innerHTML = '<img src="img.png" width="200" height="30vw">';

        const parsed = DOMParser.fromSchema(schema).parse(dom);
        expect(parsed.child(0).child(0).attrs).toMatchObject({width: '200', height: '30vw'});
    });
});

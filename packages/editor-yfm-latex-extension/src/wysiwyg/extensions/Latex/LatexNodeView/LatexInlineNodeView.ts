import {CLASSNAMES} from '../LatexSpecs/const';

import {LatexNodeView} from './LatexNodeView';
import {b, renderLatexHint} from './components/LatexHint';
import {latexNodeViewClass} from './const';

export class LatexInlineNodeView extends LatexNodeView {
    destroy() {
        this.hintRendererItem?.remove();
    }

    isDisplayMode(): boolean {
        return false;
    }

    createDOM() {
        const dom = document.createElement('span');
        dom.className = latexNodeViewClass({type: 'inline'});

        const latexViewDOM = document.createElement('span');
        latexViewDOM.className = latexNodeViewClass('preview');
        latexViewDOM.contentEditable = 'false';

        const latexInlineDOM = this.createLatexInlineDOM();

        const latexHintContainerDOM = document.createElement('div');
        latexHintContainerDOM.contentEditable = 'false';
        latexHintContainerDOM.className = b({view: 'inline'});

        dom.appendChild(latexViewDOM);
        dom.appendChild(latexInlineDOM.container);
        dom.appendChild(latexHintContainerDOM);

        const hintRendererItem = this.reactRenderer.createItem('latex-inline-hint', () =>
            renderLatexHint({}, latexHintContainerDOM),
        );

        return {
            dom,
            contentDOM: latexInlineDOM.content,
            latexViewDOM,
            latexHintContainerDOM,
            hintRendererItem,
        };
    }

    protected createLatexInlineDOM() {
        const container = document.createElement('span');
        container.classList.add(CLASSNAMES.Inline.Container);

        const sharpBefore = document.createElement('span');
        sharpBefore.classList.add(CLASSNAMES.Inline.Sharp);
        sharpBefore.contentEditable = 'false';
        sharpBefore.textContent = '$';

        const sharpAfter = sharpBefore.cloneNode(true);

        const content = document.createElement('span');
        content.classList.add(CLASSNAMES.Inline.Content);

        container.replaceChildren(sharpBefore, content, sharpAfter);

        return {container, content};
    }
}

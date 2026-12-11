import {CLASSNAMES} from '../LatexSpecs/const';

import {LatexNodeView} from './LatexNodeView';
import {b, renderLatexHint} from './components/LatexHint';
import {latexNodeViewClass} from './const';

export class LatexBlockNodeView extends LatexNodeView {
    isDisplayMode(): boolean {
        return true;
    }

    createDOM() {
        const dom = document.createElement('div');
        dom.className = latexNodeViewClass({type: 'block'});

        const latexViewDOM = document.createElement('div');
        latexViewDOM.className = latexNodeViewClass('preview');
        latexViewDOM.contentEditable = 'false';

        const contentDOM = document.createElement('div');
        contentDOM.classList.add(CLASSNAMES.Block);

        const latexHintContainerDOM = document.createElement('div');
        latexHintContainerDOM.contentEditable = 'false';
        latexHintContainerDOM.className = b({view: 'block'});

        dom.appendChild(latexHintContainerDOM);
        dom.appendChild(latexViewDOM);
        dom.appendChild(contentDOM);

        const hintRendererItem = this.reactRenderer.createItem('latex-block-hint', () =>
            renderLatexHint({}, latexHintContainerDOM),
        );

        return {dom, contentDOM, latexViewDOM, latexHintContainerDOM, hintRendererItem};
    }
}

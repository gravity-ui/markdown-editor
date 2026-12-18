import {expect} from 'playwright/core';
import {test} from 'playwright/core/extensions/html-block';

import {YFMStories} from './YfmExtensions.helpers';

test('should number HTML lines without saving the block markers @wysiwyg', async ({
    mount,
    htmlBlock,
    editor,
    expectScreenshot,
}) => {
    await mount(<YFMStories.YfmHtmlBlock width={660} initial={'::: html\n<p>Initial</p>\n:::'} />);
    await htmlBlock.openCode();
    await expect(htmlBlock.code).toBeFocused();
    await htmlBlock.code.fill('<p>First</p>\n<p>Second</p>');
    await expect(htmlBlock.numbers).toHaveText('1\n2\n3\n4');
    await expectScreenshot({component: editor.locators.component});
    await htmlBlock.save.click();
    await expect(htmlBlock.preview.locator('body')).toHaveText('First Second');
});

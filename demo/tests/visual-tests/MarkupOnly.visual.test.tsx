import {expect, test} from 'playwright/core';

import {MarkupOnly, MarkupOnlyTabFocus} from './MarkupOnly.helpers';

test.describe('MarkupOnly', () => {
    test.beforeEach(async ({page}) => {
        await page.setViewportSize({width: 820, height: 400});
    });

    test('should move focus out of the standalone editor with Tab and Shift+Tab @markup', async ({
        mount,
        editor,
        page,
        platform,
    }) => {
        await mount(<MarkupOnlyTabFocus markup={'- First item\n- Second item'} />);
        await editor.press(platform === 'darwin' ? 'Control+Shift+m' : 'Control+m');
        await editor.assertTabFocusNavigation(
            'Second item',
            page.getByRole('button', {name: 'Before editor'}),
            page.getByRole('button', {name: 'After editor'}),
        );
    });

    test('should update split preview as the document changes @markup', async ({
        mount,
        editor,
        expectScreenshot,
        page,
    }) => {
        await mount(<MarkupOnly initialMarkup="# Notes" viewWidth={780} />, {width: 780});
        await editor.switchPreview('visible');
        await editor.openSettingsPopup();
        await expect(editor.locators.modeSettings).toHaveCount(0);
        await editor.locators.splitModeSetting.click();
        await page.mouse.move(0, 0);
        await expect(editor.locators.contenteditable).toBeVisible();
        await expect(editor.locators.previewButton).toBeHidden();
        await expect(
            editor.locators.previewContent.getByRole('heading', {name: 'Notes'}),
        ).toBeVisible();
        await editor.fitViewportToEditor();
        await expectScreenshot({component: editor.locators.component, caret: 'hide'});

        await editor.fill('## Updated notes');
        await expect(
            editor.locators.previewContent.getByRole('heading', {name: 'Updated notes'}),
        ).toBeVisible();
    });

    test('should submit the focused fullscreen preview and return to editing @markup', async ({
        mount,
        editor,
        page,
    }) => {
        const submissions: string[] = [];
        await mount(
            <MarkupOnly
                initialMarkup="**Ready**"
                hidePreviewAfterSubmit
                onSubmit={(value) => submissions.push(value)}
            />,
            {width: 780},
        );
        await editor.press('Control+Shift+P');
        await expect(editor.locators.previewContent).toHaveText('Ready');
        await expect(editor.locators.component).toBeFocused();
        await page.keyboard.press('Control+Enter');
        await expect.poll(() => submissions).toEqual(['**Ready**']);
        await expect(editor.locators.previewContent).toBeHidden();
        await expect(editor.locators.contenteditable).toBeFocused();
    });

    test('should paste and search Markdown on mobile @markup', async ({
        mount,
        editor,
        page,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 390, height: 400});
        await mount(<MarkupOnly mobile initialMarkup="" viewWidth={350} />, {width: 350});
        await editor.paste('Mobile notes');
        await expect(editor.locators.contenteditable).toContainText('Mobile notes');
        await editor.fitViewportToEditor();
        await expectScreenshot({component: editor.locators.component, caret: 'hide'});

        await editor.press('ControlOrMeta+f');
        await editor.searchPanel.waitForVisible();
        await editor.searchPanel.fillFindText('notes');
        await expect(editor.searchPanel.highlightedMatches).toHaveText('notes');
        await page.keyboard.press('Escape');
        await expect(editor.locators.contenteditable).toBeFocused();
    });
});

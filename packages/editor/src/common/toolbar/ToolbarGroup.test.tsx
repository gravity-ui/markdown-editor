import {Provider} from '@gravity-ui/uikit';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect, it} from 'vitest';

import {EventEmitter} from '../utils/event-emitter';

import {Toolbar} from './Toolbar';
import type {ToolbarEvents} from './context';
import {ToolbarDataType, type ToolbarGroupData} from './types';

it('should use the toolbar item names as their values', () => {
    expect(Object.values(ToolbarDataType)).toEqual(Object.keys(ToolbarDataType));
});

it('should render kebab-case toolbar classes with item IDs', () => {
    const button = {
        id: 'note-type-info',
        title: 'Info',
        icon: {data: () => null},
        exec: () => {},
        isActive: () => false,
        isEnable: () => true,
    };
    const data: ToolbarGroupData<unknown> = [
        {...button, type: ToolbarDataType.SingleButton},
        {...button, type: ToolbarDataType.ListButton, id: 'list', data: [button]},
        {...button, type: ToolbarDataType.ButtonPopup, id: 'popup', renderPopup: () => null},
        {
            type: ToolbarDataType.ReactComponent,
            id: 'custom',
            width: 20,
            component: ({className}) => <span className={className} />,
        },
    ];

    const group = document.createElement('div');
    group.innerHTML = renderToStaticMarkup(
        <Provider>
            <Toolbar
                events={new EventEmitter<ToolbarEvents>()}
                data={[data]}
                editor={{}}
                focus={() => {}}
            />
        </Provider>,
    );

    expect(
        group.querySelector('.g-md-toolbar-group__single-button_id_note-type-info'),
    ).not.toBeNull();
    expect(group.querySelector('.g-md-toolbar-group__list-button_id_list')).not.toBeNull();
    expect(group.querySelector('.g-md-toolbar-group__button-popup_id_popup')).not.toBeNull();
    expect(group.querySelector('.g-md-toolbar-group__react-component_id_custom')).not.toBeNull();
});

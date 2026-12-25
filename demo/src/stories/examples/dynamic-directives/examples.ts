export const rating = {
    source: ':rating[3]',
    markdown: `export function parse(source, {label, attributes}) {
    const score = label ?? attributes?.match(/^value=(\\d)$/)?.[1];
    if (!/^[0-5]$/.test(score)) throw new Error('Use a score from 0 to 5');
    return Number(score);
}

export function serialize(score, {source, label}) {
    if (label === undefined) return source.replace(/value=\\d/, 'value=' + score);
    return source.replace('[' + label + ']', '[' + score + ']');
}`,
    view: `export default function render({root, value, change}) {
    for (let i = 1; i <= 5; i++) {
        const star = document.createElement('button');
        star.textContent = '★';
        star.style.cssText = 'border: 0; background: none; font-size: 26px';
        star.style.color = i <= value ? '#e58a00' : '#acb0b9';
        star.setAttribute('aria-label', i === 1 ? '1 star' : i + ' stars');
        star.setAttribute('aria-pressed', String(i === value));
        star.disabled = !change;
        star.onclick = () => change(i);
        root.append(star);
    }
}`,
};

export const toggle = {
    source: '::toggle{state=off}',
    markdown: `export function parse(source, {attributes}) {
    if (!['state=on', 'state=off'].includes(attributes)) {
        throw new Error('Expected state=on or state=off');
    }
    return attributes === 'state=on';
}

export function serialize(checked, {name}) {
    return '::' + name + '{state=' + (checked ? 'on' : 'off') + '}';
}`,
    view: `export default function render({root, value, change}) {
    const button = document.createElement('button');
    button.textContent = value ? 'Enabled' : 'Disabled';
    button.disabled = !change;
    button.onclick = () => change(!value);
    root.append(button);
}`,
};

export const poll = {
    source: ':::poll[Choose your drinks]{multiple=true}\n- [ ] Tea\n- [ ] Coffee\n:::',
    markdown: `export function parse(source, {content}) {
    return content.split('\\n').map(line => {
        const option = /^- \\[([ x])\\] (.+)$/.exec(line);
        if (!option) throw new Error('Use one checkbox per line');
        return {checked: option[1] === 'x', text: option[2]};
    });
}

export function serialize(options, {source}) {
    const header = source.split('\\n')[0];
    const lines = options.map(({checked, text}) =>
        (checked ? '- [x] ' : '- [ ] ') + text
    );
    return [header, ...lines, ':::'].join('\\n');
}`,
    view: `export default function render({root, value, change, directive}) {
    const title = document.createElement('strong');
    title.textContent = directive.label;
    root.append(title);
    const multiple = directive.attributes === 'multiple=true';
    value.forEach(({text, checked}, index) => {
        const button = document.createElement('button');
        button.textContent = text;
        button.setAttribute('aria-pressed', String(checked));
        button.style.cssText = 'margin-left: 8px; padding: 4px 12px';
        if (checked) button.style.background = '#a6dfbd';
        button.disabled = !change;
        button.onclick = () => change(value.map((option, i) => ({
            ...option,
            checked: i === index ? !checked : multiple && option.checked
        })));
        root.append(button);
    });
}`,
};

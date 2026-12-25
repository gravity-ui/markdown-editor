export const rating = {
    name: 'rating',
    body: '3',
    markdown: `export function parse(body) {
    const score = Number(body);
    if (!Number.isInteger(score) || score < 0 || score > 5) {
        throw new Error('Use a score from 0 to 5');
    }
    return score;
}

export function serialize(score) {
    return String(score);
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
    name: 'toggle',
    body: 'off',
    markdown: `export function parse(body) {
    return body === 'on';
}

export function serialize(checked) {
    return checked ? 'on' : 'off';
}`,
    view: `export default function render({root, value, change}) {
    const button = document.createElement('button');
    button.textContent = value ? 'Enabled' : 'Disabled';
    button.disabled = !change;
    button.onclick = () => change(!value);
    root.append(button);
}`,
};

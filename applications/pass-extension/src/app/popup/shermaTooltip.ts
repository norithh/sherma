let tip: HTMLDivElement | null = null;
let held: { el: Element; text: string; restore: () => void } | null = null;

const hide = () => {
    tip?.remove();
    tip = null;
    held?.restore();
    held = null;
};

const grab = (target: Element) => {
    const withTitle = target.closest('[title]');
    const title = withTitle?.getAttribute('title');
    if (withTitle && title) {
        withTitle.removeAttribute('title');
        return { el: withTitle, text: title, restore: () => withTitle.setAttribute('title', title) };
    }

    const svgTitle = target.closest('svg')?.querySelector(':scope > title');
    const text = svgTitle?.textContent;
    if (svgTitle && text) {
        svgTitle.textContent = '';
        return { el: svgTitle.parentElement!, text, restore: () => (svgTitle.textContent = text) };
    }

    return null;
};

const show = () => {
    if (!held) return;
    tip = document.createElement('div');
    tip.className = 'sherma-tip';
    tip.textContent = held.text;
    document.body.appendChild(tip);

    const anchor = held.el.getBoundingClientRect();
    const { width, height } = tip.getBoundingClientRect();
    const left = Math.min(Math.max(4, anchor.left + anchor.width / 2 - width / 2), window.innerWidth - width - 4);
    const below = anchor.bottom + 6 + height < window.innerHeight;
    tip.style.left = `${left}px`;
    tip.style.top = `${below ? anchor.bottom + 6 : anchor.top - height - 6}px`;
};

/** Replaces native browser tooltips (title attributes, svg titles) with a themed one */
export const setupTooltips = () => {
    document.addEventListener('mouseover', (evt) => {
        if (!(evt.target instanceof Element) || held?.el.contains(evt.target)) return;
        hide();
        held = grab(evt.target);
        show();
    });

    document.addEventListener('mouseout', (evt) => {
        if (held && !held.el.contains(evt.relatedTarget as Node | null)) hide();
    });

    for (const type of ['mousedown', 'keydown', 'scroll', 'blur']) window.addEventListener(type, hide, true);
};

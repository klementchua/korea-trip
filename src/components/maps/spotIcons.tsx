import type { SpotIconId } from '../../types';

/** Geometric landmark glyphs, same stroke language as Icon.tsx. */
const PATHS: Record<SpotIconId, string> = {
  cathedral: `<polygon points="12,2 13.2,7 18,7 14,10 15.4,15 12,12.2 8.6,15 10,10 6,7 10.8,7"/><polygon points="9,16 15,16 16,22 8,22"/>`,
  palace: `<polygon points="3,10 7,6 12,10 17,6 21,10 21,20 3,20"/><line x1="8" y1="20" x2="8" y2="14"/><line x1="12" y1="20" x2="12" y2="14"/><line x1="16" y1="20" x2="16" y2="14"/>`,
  shrine: `<line x1="4" y1="7" x2="20" y2="7"/><line x1="6" y1="7" x2="6" y2="20"/><line x1="18" y1="7" x2="18" y2="20"/><line x1="3" y1="11" x2="21" y2="11"/><line x1="6" y1="20" x2="18" y2="20"/>`,
  temple: `<polygon points="12,2 18,7 6,7"/><polygon points="5,10 19,10 17,14 7,14"/><polygon points="7,16 17,16 15,20 9,20"/><line x1="12" y1="20" x2="12" y2="22"/>`,
  gate: `<polygon points="4,20 4,8 8,4 16,4 20,8 20,20"/><polygon points="9,20 9,12 15,12 15,20"/>`,
  fortress: `<polygon points="3,10 3,20 21,20 21,10 18,10 18,7 15,7 15,10 12,10 12,7 9,7 9,10 6,10 6,7 3,10"/>`,
  museum: `<polygon points="4,9 12,4 20,9"/><line x1="6" y1="9" x2="6" y2="18"/><line x1="10" y1="9" x2="10" y2="18"/><line x1="14" y1="9" x2="14" y2="18"/><line x1="18" y1="9" x2="18" y2="18"/><line x1="3" y1="18" x2="21" y2="18"/><line x1="3" y1="21" x2="21" y2="21"/>`,
  tower: `<polygon points="12,2 14,8 10,8"/><polygon points="9,8 15,8 16,20 8,20"/><line x1="6" y1="20" x2="18" y2="20"/><line x1="12" y1="8" x2="12" y2="20"/>`,
  market: `<polygon points="3,10 12,4 21,10"/><polygon points="5,10 19,10 19,20 5,20"/><line x1="12" y1="10" x2="12" y2="20"/>`,
  fish: `<polygon points="3,12 9,7 16,7 20,12 16,17 9,17"/><polygon points="16,9 22,6 22,18 16,15"/><circle cx="7" cy="11" r="0.8" fill="currentColor" stroke="none"/>`,
  campus: `<polygon points="3,10 12,5 21,10"/><polygon points="6,10 6,18 18,18 18,10"/><polygon points="10,18 10,13 14,13 14,18"/>`,
  observatory: `<polygon points="9,4 15,4 16,8 8,8"/><polygon points="8,8 16,8 18,18 6,18"/><line x1="5" y1="18" x2="19" y2="18"/><line x1="12" y1="2" x2="12" y2="4"/>`,
  pond: `<polygon points="4,9 8,6 16,6 20,9 20,15 16,18 8,18 4,15"/><polygon points="8,10 12,8 16,11 14,14 9,13"/>`,
  books: `<polygon points="4,6 10,6 10,20 4,20"/><polygon points="11,5 17,5 17,20 11,20"/><line x1="7" y1="6" x2="7" y2="20"/><line x1="14" y1="5" x2="14" y2="20"/>`,
  memorial: `<polygon points="12,3 14,9 20,9 15,13 17,20 12,16 7,20 9,13 4,9 10,9"/>`,
  port: `<polygon points="3,16 21,16 19,20 5,20"/><line x1="14" y1="16" x2="14" y2="4"/><polygon points="14,5 20,9 14,9"/><line x1="8" y1="16" x2="8" y2="10"/>`,
  grove: `<line x1="7" y1="21" x2="7" y2="8"/><line x1="12" y1="21" x2="12" y2="3"/><line x1="17" y1="21" x2="17" y2="9"/><polyline points="7,11 4,8 7,8"/><polyline points="12,6 9,3 12,3"/><polyline points="17,12 20,9 17,9"/>`,
};

export const SPOT_ICON_IDS = Object.keys(PATHS) as SpotIconId[];

export function SpotGlyph({ icon, className }: { icon: SpotIconId; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="miter"
      dangerouslySetInnerHTML={{ __html: PATHS[icon] }}
    />
  );
}

export function createSpotMarker(icon: SpotIconId, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'spot-pin';
  button.dataset.collected = '0';
  button.setAttribute('aria-label', label);
  button.innerHTML = `
    <svg class="spot-hex" viewBox="0 0 40 40" aria-hidden="true">
      <polygon points="20,3 35,11 35,29 20,37 5,29 5,11" fill="#2b1d3a" opacity="0.22" transform="translate(1.5 2.5)"/>
      <polygon class="spot-hex-fill" points="20,3 35,11 35,29 20,37 5,29 5,11" fill="#fff7fa" stroke="#2b1d3a" stroke-width="2.5"/>
    </svg>
    <span class="spot-glyph"></span>
    <svg class="spot-tick" viewBox="0 0 24 24" aria-hidden="true">
      <polyline points="5,12 10,17 19,7" fill="none" stroke="#2b1d3a" stroke-width="2.5" stroke-linejoin="miter"/>
    </svg>
  `;
  const glyph = button.querySelector('.spot-glyph');
  if (glyph) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linejoin', 'miter');
    svg.innerHTML = PATHS[icon];
    glyph.replaceChildren(svg);
  }
  const name = document.createElement('span');
  name.className = 'spot-name';
  name.textContent = label;
  button.append(name);
  return button;
}

export function setSpotCollected(el: HTMLButtonElement, collected: boolean): void {
  el.dataset.collected = collected ? '1' : '0';
  const fill = el.querySelector('.spot-hex-fill');
  if (fill) fill.setAttribute('fill', collected ? '#ffe27a' : '#fff7fa');
  const base = el.getAttribute('aria-label')?.replace(/, has photos$/, '') ?? '';
  el.setAttribute('aria-label', collected ? `${base}, has photos` : base);
}

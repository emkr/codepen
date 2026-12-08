import { config, icon } from '@fortawesome/fontawesome-svg-core';
import { faChevronDown, faChevronLeft, faChevronRight, faStar } from '@fortawesome/pro-regular-svg-icons';
import { faStar as faStarFilled } from '@fortawesome/pro-solid-svg-icons';

config.autoAddCss = false;

function renderIcon(element, definition) {
  const [svg] = icon(definition).node;
  element.replaceChildren(svg);
}

const toggle = document.querySelector('#toggle-controls');
const controls = document.querySelector('#controls-body');
const controlsTitle = document.querySelector('#controls-title');
renderIcon(toggle, faChevronLeft);
const preview = document.querySelector('#preview-text');

toggle.addEventListener('click', () => {
  const expanded = controls.hidden;
  const label = expanded ? 'Collapse controls' : 'Expand controls';

  controls.hidden = !expanded;
  controlsTitle.hidden = !expanded;
  toggle.setAttribute('aria-expanded', String(expanded));
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
  renderIcon(toggle, expanded ? faChevronLeft : faChevronRight);
});

const input = document.querySelector('#preview-input');
const sizeInput = document.querySelector('#font-size');
const weightInput = document.querySelector('#font-weight');
const spacingInput = document.querySelector('#letter-spacing');
const lineHeightInput = document.querySelector('#line-height');
const spacingValue = document.querySelector('#letter-spacing-value');
const lineHeightValue = document.querySelector('#line-height-value');
const sizeValue = document.querySelector('#font-size-value');
const weightValue = document.querySelector('#font-weight-value');
const picker = document.querySelector('#font-picker');
const pickerSummary = picker.querySelector('summary');
const currentFont = document.querySelector('#current-font');
const fontSearch = document.querySelector('#font-search');
const fontOptions = document.querySelector('#font-options');
const previousFonts = document.querySelector('#previous-fonts');
const nextFonts = document.querySelector('#next-fonts');
const fontPage = document.querySelector('#font-page');
const favoritesFilter = document.querySelector('#show-favorites');
const favoriteCount = document.querySelector('#favorite-count');
const previousFavorite = document.querySelector('#previous-favorite');
const nextFavorite = document.querySelector('#next-favorite');
renderIcon(previousFavorite, faChevronLeft);
renderIcon(nextFavorite, faChevronRight);
renderIcon(picker.querySelector('.font-picker-caret'), faChevronDown);
const storageKey = 'portfolio-studio-settings';
const fields = [input, sizeInput, weightInput, spacingInput, lineHeightInput];
let settings = {};
try {
  settings = JSON.parse(localStorage.getItem(storageKey)) ?? {};
} catch {
  // The controls still work when browser storage is unavailable.
}
let selectedFamily = typeof settings.family === 'string' ? settings.family : '';
const favoriteFamilies = new Set(Array.isArray(settings.favorites)
  ? settings.favorites.filter((family) => typeof family === 'string' && family)
  : []);
let favoritesOnly = false;
favoriteCount.textContent = favoriteFamilies.size;

for (const field of fields) {
  if (typeof settings[field.id] === 'string') field.value = settings[field.id];
}

function saveSettings() {
  const values = Object.fromEntries(fields.map(({ id, value }) => [id, value]));
  try {
    localStorage.setItem(storageKey, JSON.stringify({ ...values, family: selectedFamily, favorites: [...favoriteFamilies] }));
  } catch {
    // Keep the current session usable when browser storage is unavailable.
  }
}
const fontStatus = document.querySelector('#font-status');
const context = preview.getContext('2d');
const ink = getComputedStyle(preview).color;
const segmenter = new Intl.Segmenter();
const catalog = new Map();
let fontRequest = 0;
let activeStylesheet;

function wrapText(text, maxWidth) {
  const lines = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.match(/\s*\S+|\s+$/g) ?? []) {
      if (line && context.measureText(line + word).width > maxWidth) {
        lines.push(line.trimEnd());
        line = '';
      }
      const part = line ? word : word.trimStart();
      if (context.measureText(part).width <= maxWidth) {
        line += part;
        continue;
      }
      for (const { segment } of segmenter.segment(part)) {
        if (line && context.measureText(line + segment).width > maxWidth) {
          lines.push(line);
          line = '';
        }
        line += segment;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

function drawPreview() {
  const { width, height } = preview.getBoundingClientRect();
  if (!width || !height) return;

  const scale = window.devicePixelRatio;
  preview.width = Math.round(width * scale);
  preview.height = Math.round(height * scale);
  context.setTransform(preview.width / width, 0, 0, preview.height / height, 0, 0);

  const size = sizeInput.valueAsNumber;
  const weight = weightInput.valueAsNumber;
  const spacingPixels = spacingInput.valueAsNumber;
  const lineHeightMultiplier = lineHeightInput.valueAsNumber;
  const family = activeStylesheet?.dataset.family;
  const stack = family ? `${CSS.escape(family)}, system-ui, sans-serif` : 'system-ui, sans-serif';
  sizeValue.textContent = `${size} px`;
  sizeInput.setAttribute('aria-valuetext', `${size} pixels`);
  weightValue.textContent = weight;
  spacingValue.textContent = `${spacingPixels} px`;
  spacingInput.setAttribute('aria-valuetext', `${spacingPixels} pixels`);
  lineHeightValue.textContent = `${lineHeightMultiplier.toFixed(2)}×`;
  lineHeightInput.setAttribute('aria-valuetext', `${lineHeightMultiplier} times font size`);
  preview.setAttribute('aria-label', input.value || 'Empty text preview');

  context.font = `${weight} ${size}px ${stack}`;
  context.letterSpacing = `${spacingPixels}px`;
  context.fillStyle = ink;
  context.textAlign = 'center';
  const lines = wrapText(input.value, width * 0.88);
  const lineHeight = size * lineHeightMultiplier;
  const spacing = (lines.length - 1) * lineHeight;
  const first = context.measureText(lines[0]);
  const last = context.measureText(lines.at(-1));
  const top = lines[0] ? first.actualBoundingBoxAscent : size * 0.75;
  const bottom = lines.at(-1) ? last.actualBoundingBoxDescent : size * 0.25;
  const baseline = (height - spacing + top - bottom) / 2;

  lines.forEach((line, index) => {
    const { actualBoundingBoxLeft, actualBoundingBoxRight } = context.measureText(line);
    const center = width / 2 + (actualBoundingBoxLeft - actualBoundingBoxRight) / 2;
    context.fillText(line, center, baseline + index * lineHeight, width * 0.88);
  });
}

for (const control of fields) {
  control.addEventListener('input', () => {
    drawPreview();
    saveSettings();
  });
}
new ResizeObserver(drawPreview).observe(preview);
window.addEventListener('resize', drawPreview);
document.fonts.addEventListener('loadingdone', drawPreview);

function availableFavorites() {
  return Array.from(favoriteFamilies).filter((family) => catalog.has(family));
}

function updateFavoriteNavigation() {
  const favorites = availableFavorites();
  const disabled = favorites.length === 0 || (
    favorites.length === 1 && favorites[0] === selectedFamily
  );
  previousFavorite.disabled = disabled;
  nextFavorite.disabled = disabled;
}

for (const [button, direction] of [[previousFavorite, -1], [nextFavorite, 1]]) {
  button.addEventListener('click', () => {
    const favorites = availableFavorites();
    if (!favorites.length) return;

    const current = favorites.indexOf(selectedFamily);
    const start = current === -1 ? (direction === 1 ? -1 : 0) : current;
    const next = (start + direction + favorites.length) % favorites.length;
    applyFont(favorites[next]);
  });
}

async function loadFontList() {
  try {
    const response = await fetch('https://api.fontsource.org/v1/fonts', {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Font list unavailable');

    const fonts = await response.json();
    const googleFonts = fonts
      .filter(({ type }) => type === 'google')
      .sort((first, second) => first.family.localeCompare(second.family));

    for (const font of googleFonts) catalog.set(font.family, font);
    if (!catalog.size) throw new Error('Font list is empty');

    renderFontOptions();
    updateFavoriteNavigation();
    if (catalog.has(selectedFamily)) applyFont(selectedFamily);
    else fontStatus.textContent = '';
  } catch {
    fontStatus.textContent = 'Couldn’t load Google Fonts. Reload the page to try again.';
  }
}

function applyFont(family) {
  selectedFamily = family;
  currentFont.textContent = family || 'System Sans';
  pickerSummary.title = currentFont.textContent;
  updateFavoriteNavigation();
  saveSettings();
  const request = ++fontRequest;
  const font = catalog.get(family);

  if (!family) {
    activeStylesheet?.remove();
    activeStylesheet = undefined;
    drawPreview();
    fontStatus.textContent = 'Using the system font.';
    return;
  }

  const url = new URL('https://fonts.googleapis.com/css2');
  const weights = [...font.weights].sort((first, second) => first - second);
  url.searchParams.set('family', `${family}:wght@${weights.join(';')}`);
  url.searchParams.set('display', 'swap');

  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = url;
  stylesheet.dataset.family = family;
  fontStatus.textContent = `Loading ${family}…`;

  stylesheet.addEventListener('load', async () => {
    try {
      const fontName = CSS.escape(family);
      const faces = await document.fonts.load(`${weightInput.value} 1rem ${fontName}`);
      if (!faces.length) throw new Error('Font unavailable');
      if (request !== fontRequest) {
        stylesheet.remove();
        return;
      }
      activeStylesheet?.remove();
      activeStylesheet = stylesheet;
      drawPreview();
      fontStatus.textContent = `Using ${family}.`;
    } catch {
      showFontError();
    }
  }, { once: true });

  function showFontError() {
    stylesheet.remove();
    if (request === fontRequest) {
      selectedFamily = activeStylesheet?.dataset.family ?? '';
      currentFont.textContent = selectedFamily || 'System Sans';
      pickerSummary.title = currentFont.textContent;
      updateFavoriteNavigation();
      saveSettings();
      fontStatus.textContent = `Couldn’t load ${family}. Try selecting it again.`;
    }
  }

  stylesheet.addEventListener('error', showFontError, { once: true });
  document.head.append(stylesheet);
}

// Google Fonts Analytics, ranked by Total Views on December 7, 2026.
const popularFamilies = [
  'Roboto',
  'Open Sans',
  'Google Sans',
  'Lato',
  'Noto Sans JP',
  'Montserrat',
  'Poppins',
  'Roboto Condensed',
  'Oswald',
  'Inter',
];

const fontCategories = new Map([
  ['popular', 'Popular'],
  ['system', 'System'],
  ['serif', 'Serif'],
  ['sans-serif', 'Sans serif'],
  ['display', 'Display'],
  ['handwriting', 'Handwriting'],
  ['monospace', 'Monospace'],
  ['other', 'Other'],
]);
const pageSize = 18;
let pageIndex = 0;
let optionStylesheet;

function previewWeight(weights) {
  return weights.reduce((closest, candidate) =>
    Math.abs(candidate - 400) < Math.abs(closest - 400) ? candidate : closest,
  );
}

function renderFontOptions() {
  if (!picker.open) return;

  const query = fontSearch.value.trim().toLowerCase();
  const showPopular = !favoritesOnly && !query;
  const popularFonts = showPopular
    ? popularFamilies.filter((family) => catalog.has(family))
    : [];
  const featured = new Set(popularFonts);
  const entries = [
    ...popularFonts.map((family) => ({ ...catalog.get(family), label: family, category: 'popular' })),
    { family: '', label: 'System Sans', category: 'system' },
    ...Array.from(catalog.values())
      .filter(({ family }) => !featured.has(family))
      .map((font) => ({
        ...font,
        label: font.family,
        category: fontCategories.has(font.category) ? font.category : 'other',
      })),
  ];
  const matches = Array.from(fontCategories.keys()).flatMap((category) =>
    entries.filter((entry) => entry.category === category
      && (!favoritesOnly || favoriteFamilies.has(entry.family))
      && entry.label.toLowerCase().includes(query)),
  );
  const pageCount = Math.ceil(matches.length / pageSize);
  pageIndex = Math.min(pageIndex, Math.max(0, pageCount - 1));
  const visible = matches.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);

  fontOptions.replaceChildren();
  let previousCategory;
  for (const { family, label, category } of visible) {
    if (category !== previousCategory) {
      const heading = document.createElement('h2');
      heading.className = 'font-category';
      heading.textContent = fontCategories.get(category);
      fontOptions.append(heading);
      previousCategory = category;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.family = family;
    button.setAttribute('aria-pressed', String(selectedFamily === family));
    if (family) {
      button.style.fontFamily = `${CSS.escape(family)}, system-ui, sans-serif`;
      button.style.fontWeight = previewWeight(catalog.get(family).weights);
    }
    const row = document.createElement('div');
    row.className = 'font-option';
    row.append(button);
    if (family) {
      const star = document.createElement('button');
      star.type = 'button';
      star.className = 'favorite-star';
      star.dataset.favorite = family;
      updateStar(star, family);
      row.append(star);
    }
    fontOptions.append(row);
  }

  previousFonts.disabled = pageIndex === 0;
  nextFonts.disabled = pageIndex >= pageCount - 1;
  fontPage.textContent = pageCount
    ? `${pageIndex + 1} of ${pageCount}`
    : favoritesOnly && !query ? 'No favorites yet' : 'No matching fonts';
  fontOptions.scrollTop = 0;

  optionStylesheet?.remove();
  const fonts = visible.filter(({ family }) => family);
  if (!fonts.length) return;

  const url = new URL('https://fonts.googleapis.com/css2');
  for (const { family, weights } of fonts.sort((first, second) => first.family.localeCompare(second.family))) {
    url.searchParams.append('family', `${family}:wght@${previewWeight(weights)}`);
  }
  url.searchParams.set('text', [...new Set(fonts.map(({ family }) => family).join(''))].join(''));
  url.searchParams.set('display', 'swap');
  optionStylesheet = document.createElement('link');
  optionStylesheet.rel = 'stylesheet';
  optionStylesheet.href = url;
  document.head.append(optionStylesheet);
}

picker.addEventListener('toggle', () => {
  if (picker.open) {
    renderFontOptions();
    fontSearch.focus();
  } else {
    optionStylesheet?.remove();
  }
});

picker.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && picker.open) {
    picker.open = false;
    pickerSummary.focus();
  }
});

document.addEventListener('click', (event) => {
  if (picker.open && !event.composedPath().includes(picker)) picker.open = false;
});

fontSearch.addEventListener('input', () => {
  pageIndex = 0;
  renderFontOptions();
});

for (const [button, direction] of [[previousFonts, -1], [nextFonts, 1]]) {
  button.addEventListener('click', () => {
    pageIndex += direction;
    renderFontOptions();
    if (button.disabled) (direction < 0 ? nextFonts : previousFonts).focus();
  });
}

favoritesFilter.addEventListener('click', () => {
  favoritesOnly = !favoritesOnly;
  favoritesFilter.setAttribute('aria-pressed', String(favoritesOnly));
  fontSearch.value = '';
  pageIndex = 0;
  renderFontOptions();
});

function updateStar(star, family) {
  const favorited = favoriteFamilies.has(family);
  renderIcon(star, favorited ? faStarFilled : faStar);
  star.setAttribute('aria-label', `Favorite ${family}`);
  star.setAttribute('aria-pressed', String(favorited));
  star.title = favorited ? 'Remove from favorites' : 'Add to favorites';
}

fontOptions.addEventListener('click', (event) => {
  const star = event.target.closest('button[data-favorite]');
  if (star) {
    const family = star.dataset.favorite;
    if (!favoriteFamilies.delete(family)) favoriteFamilies.add(family);
    favoriteCount.textContent = favoriteFamilies.size;
    updateFavoriteNavigation();
    saveSettings();

    if (favoritesOnly) {
      renderFontOptions();
      const nextStar = fontOptions.querySelector('[data-favorite]');
      (nextStar ?? favoritesFilter).focus();
    } else {
      updateStar(star, family);
    }
    return;
  }

  const option = event.target.closest('button[data-family]');
  if (!option) return;

  picker.open = false;
  optionStylesheet?.remove();
  pickerSummary.focus();
  applyFont(option.dataset.family);
});

loadFontList();

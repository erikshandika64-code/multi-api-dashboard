/* ============================================================
   API EXPLORER — PORTFOLIO PROJECT
   JavaScript: Weather + Country + Quotes integrations
   All vanilla JS, no dependencies, no API key required.
   ============================================================ */

'use strict';

/* ── UTILITY HELPERS ── */
const $ = id => document.getElementById(id);
const show = el => el.classList.remove('hidden');
const hide = el => el.classList.add('hidden');

function fmt(num) {
  return new Intl.NumberFormat('id-ID').format(num);
}

function setLoading(prefix, on) {
  const loader = $(prefix + '-loading');
  const result = $(prefix + '-result');
  const error  = $(prefix + '-error');
  if (on) {
    hide(result); hide(error); show(loader);
  } else {
    hide(loader);
  }
}

function showError(prefix, msg) {
  const error = $(prefix + '-error');
  error.textContent = '⚠ ' + msg;
  show(error);
}

/* ============================================================
   1. WEATHER API
   Uses: Open-Meteo (weather) + Nominatim (geocoding)
   No API key required.
   ============================================================ */

const WMO_CODES = {
  0:  ['Clear Sky',         '☀️'],
  1:  ['Mostly Clear',      '🌤'],
  2:  ['Partly Cloudy',     '⛅'],
  3:  ['Overcast',          '☁️'],
  45: ['Foggy',             '🌫'],
  48: ['Rime Fog',          '🌫'],
  51: ['Light Drizzle',     '🌦'],
  53: ['Moderate Drizzle',  '🌦'],
  55: ['Heavy Drizzle',     '🌧'],
  61: ['Slight Rain',       '🌧'],
  63: ['Moderate Rain',     '🌧'],
  65: ['Heavy Rain',        '🌧'],
  71: ['Slight Snow',       '❄️'],
  73: ['Moderate Snow',     '🌨'],
  75: ['Heavy Snow',        '❄️'],
  80: ['Slight Showers',    '🌦'],
  81: ['Moderate Showers',  '🌧'],
  82: ['Violent Showers',   '⛈'],
  85: ['Slight Snow Shower','🌨'],
  86: ['Heavy Snow Shower', '🌨'],
  95: ['Thunderstorm',      '⛈'],
  99: ['Thunderstorm+Hail', '⛈'],
};

async function getWeather() {
  const city = $('city-input').value.trim();
  if (!city) return;

  setLoading('weather', true);

  try {
    // Step 1: Geocode city name → lat/lon
    const geoURL = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)}&format=json&limit=1`;
    const geoRes  = await fetch(geoURL, {
      headers: { 'Accept-Language': 'en' }
    });
    const geoData = await geoRes.json();

    if (!geoData.length) {
      throw new Error(`Kota "${city}" tidak ditemukan. Coba nama lain.`);
    }

    const { lat, lon, display_name } = geoData[0];
    const cityLabel = display_name.split(',')[0];

    // Step 2: Get weather from Open-Meteo
    const weatherURL = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&wind_speed_unit=kmh&timezone=auto`;
    const wRes  = await fetch(weatherURL);
    const wData = await wRes.json();

    const cur  = wData.current;
    const code = cur.weather_code;
    const [desc, icon] = WMO_CODES[code] ?? ['Unknown', '🌡'];

    // Render
    $('weather-city').textContent      = cityLabel;
    $('weather-temp').textContent      = `${Math.round(cur.temperature_2m)}°C`;
    $('weather-desc').textContent      = desc;
    $('weather-icon').textContent      = icon;
    $('weather-humidity').textContent  = `${cur.relative_humidity_2m}%`;
    $('weather-wind').textContent      = `${cur.wind_speed_10m} km/h`;
    $('weather-code').textContent      = `WMO ${code}`;

    setLoading('weather', false);
    show($('weather-result'));

  } catch (err) {
    setLoading('weather', false);
    showError('weather', err.message || 'Gagal mengambil data cuaca.');
  }
}

$('weather-btn').addEventListener('click', getWeather);
$('city-input').addEventListener('keydown', e => e.key === 'Enter' && getWeather());


/* ============================================================
   2. COUNTRY API
   Uses: restcountries.com (free, no key)
   ============================================================ */

async function getCountry() {
  const name = $('country-input').value.trim();
  if (!name) return;

  setLoading('country', true);

  try {
    const url = `https://restcountries.com/v3.1/name/${encodeURIComponent(name)}?fullText=false&fields=name,flags,capital,continents,population,languages,currencies,idd,cca2`;
    const res  = await fetch(url);

    if (!res.ok) {
      if (res.status === 404) throw new Error(`Negara "${name}" tidak ditemukan.`);
      throw new Error('Gagal menghubungi REST Countries API.');
    }

    const data = await res.json();
    const c = data[0]; // take first match

    // Languages
    const langs = c.languages
      ? Object.values(c.languages).join(', ')
      : '—';

    // Currencies
    const currencies = c.currencies
      ? Object.values(c.currencies).map(cu => `${cu.name} (${cu.symbol ?? ''})`).join(', ')
      : '—';

    // Phone code
    const root     = c.idd?.root ?? '';
    const suffixes = c.idd?.suffixes ?? [];
    const phone    = suffixes.length === 1 ? root + suffixes[0] : root;

    // Flag emoji from cca2
    const flag = c.flags?.emoji
      ?? [...c.cca2].map(ch => String.fromCodePoint(ch.charCodeAt(0) + 0x1F1A5)).join('');

    // Render
    $('country-flag').textContent       = flag;
    $('country-name').textContent       = c.name.common;
    $('country-official').textContent   = c.name.official;
    $('country-capital').textContent    = (c.capital ?? ['—'])[0];
    $('country-continent').textContent  = (c.continents ?? ['—'])[0];
    $('country-population').textContent = fmt(c.population);
    $('country-lang').textContent       = langs;
    $('country-currency').textContent   = currencies;
    $('country-phone').textContent      = phone || '—';

    setLoading('country', false);
    show($('country-result'));

  } catch (err) {
    setLoading('country', false);
    showError('country', err.message || 'Gagal mengambil data negara.');
  }
}

$('country-btn').addEventListener('click', getCountry);
$('country-input').addEventListener('keydown', e => e.key === 'Enter' && getCountry());


/* ============================================================
   3. QUOTES API
   Uses: api.quotable.io (free, no key)
   ============================================================ */

async function getQuote() {
  const tag = $('quote-tag').value;

  setLoading('quote', true);

  try {
    const baseURL = 'https://api.quotable.io/quotes/random?limit=1';
    const url = tag ? `${baseURL}&tags=${encodeURIComponent(tag)}` : baseURL;

    const res  = await fetch(url);
    if (!res.ok) throw new Error('Gagal menghubungi Quotable API.');

    const data = await res.json();
    if (!data.length) throw new Error('Tidak ada kutipan untuk kategori ini.');

    const q = data[0];

    $('quote-text').textContent   = q.content;
    $('quote-author').textContent = `— ${q.author}`;

    // Render tag pills
    const tagsEl = $('quote-tags');
    tagsEl.innerHTML = q.tags
      .map(t => `<span class="tag-pill">${t}</span>`)
      .join('');

    setLoading('quote', false);
    show($('quote-result'));

  } catch (err) {
    setLoading('quote', false);
    showError('quote', err.message || 'Gagal mengambil kutipan.');
  }
}

$('quote-btn').addEventListener('click', getQuote);

/* ── Auto-load a quote on page ready ── */
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(getQuote, 600);
});

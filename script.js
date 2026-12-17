/**
 * SkyPulse Live Weather Dashboard
 * Integrates Open-Meteo Geocoding & Forecast APIs via Fetch + Async/Await.
 * Uses safe DOM creation (no innerHTML injection) and LocalStorage persistence.
 */

(() => {
  'use strict';

  const DEFAULT_CITY = 'Vijayawada, Andhra Pradesh';
  const STORAGE_KEY = 'skypulse_last_city';
  const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
  const FORECAST_API = 'https://api.open-meteo.com/v1/forecast';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // DOM Elements
  const searchForm = document.getElementById('search-form');
  const searchField = document.querySelector('.search-field');
  const cityInput = document.getElementById('city-input');
  const searchBtn = document.getElementById('search-btn');
  const searchValidation = document.getElementById('search-validation');
  const refreshBtn = document.getElementById('refresh-btn');
  const clearBtn = document.getElementById('clear-btn');

  const loadingState = document.getElementById('loading-state');
  const loadingMessage = document.getElementById('loading-message');
  const errorState = document.getElementById('error-state');
  const errorTitle = document.getElementById('error-title');
  const errorDescription = document.getElementById('error-description');
  const errorRetryBtn = document.getElementById('error-retry-btn');
  const errorDefaultBtn = document.getElementById('error-default-btn');
  const emptyState = document.getElementById('empty-state');
  const emptyDefaultBtn = document.getElementById('empty-default-btn');
  const weatherContent = document.getElementById('weather-content');

  const dayNightBadge = document.getElementById('day-night-badge');
  const dayNightIcon = document.getElementById('day-night-icon');
  const dayNightText = document.getElementById('day-night-text');
  const updatedTimeEl = document.getElementById('updated-time');
  const cityNameEl = document.getElementById('city-name');
  const cityRegionEl = document.getElementById('city-region');
  const currentWeatherIconEl = document.getElementById('current-weather-icon');
  const currentTempEl = document.getElementById('current-temp');
  const weatherDescEl = document.getElementById('weather-desc');

  const feelsLikeEl = document.getElementById('feels-like');
  const feelsLikeHintEl = document.getElementById('feels-like-hint');
  const humidityEl = document.getElementById('humidity');
  const humidityFillEl = document.getElementById('humidity-fill');
  const humidityHintEl = document.getElementById('humidity-hint');
  const windSpeedEl = document.getElementById('wind-speed');
  const windHintEl = document.getElementById('wind-hint');
  const cycleStatusEl = document.getElementById('cycle-status');
  const locationCoordsEl = document.getElementById('location-coords');

  const forecastTimezoneEl = document.getElementById('forecast-timezone');
  const forecastGridEl = document.getElementById('forecast-grid');
  const storageStatusEl = document.getElementById('storage-status');

  let activeQuery = DEFAULT_CITY;
  let lastAttemptedQuery = DEFAULT_CITY;
  let isFetching = false;

  /**
   * WMO Weather Interpretation Codes mapped to descriptions and icon categories.
   */
  const WEATHER_CODE_MAP = {
    0: { description: 'Clear sky', icon: 'clear' },
    1: { description: 'Mainly clear', icon: 'mainly-clear' },
    2: { description: 'Partly cloudy', icon: 'partly-cloudy' },
    3: { description: 'Overcast', icon: 'cloudy' },
    45: { description: 'Fog', icon: 'fog' },
    48: { description: 'Depositing rime fog', icon: 'fog' },
    51: { description: 'Light drizzle', icon: 'drizzle' },
    53: { description: 'Moderate drizzle', icon: 'drizzle' },
    55: { description: 'Dense drizzle', icon: 'drizzle' },
    56: { description: 'Light freezing drizzle', icon: 'drizzle' },
    57: { description: 'Dense freezing drizzle', icon: 'drizzle' },
    61: { description: 'Slight rain', icon: 'rain' },
    63: { description: 'Moderate rain', icon: 'rain' },
    65: { description: 'Heavy rain', icon: 'rain' },
    66: { description: 'Light freezing rain', icon: 'rain' },
    67: { description: 'Heavy freezing rain', icon: 'rain' },
    71: { description: 'Slight snow fall', icon: 'snow' },
    73: { description: 'Moderate snow fall', icon: 'snow' },
    75: { description: 'Heavy snow fall', icon: 'snow' },
    77: { description: 'Snow grains', icon: 'snow' },
    80: { description: 'Slight rain showers', icon: 'rain' },
    81: { description: 'Moderate rain showers', icon: 'rain' },
    82: { description: 'Violent rain showers', icon: 'rain' },
    85: { description: 'Slight snow showers', icon: 'snow' },
    86: { description: 'Heavy snow showers', icon: 'snow' },
    95: { description: 'Thunderstorm', icon: 'thunder' },
    96: { description: 'Thunderstorm with hail', icon: 'thunder' },
    99: { description: 'Severe thunderstorm with hail', icon: 'thunder' }
  };

  const getWeatherInfo = (code) =>
    WEATHER_CODE_MAP[code] || { description: 'Cloudy conditions', icon: 'cloudy' };

  /**
   * Safe SVG element builder helper (avoids innerHTML).
   */
  const svgEl = (tag, attrs = {}) => {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, value]) => {
      el.setAttribute(key, String(value));
    });
    return el;
  };

  /**
   * Builds a clean, vector weather icon based on mapped icon type and day/night status.
   */
  const createWeatherIcon = (iconType, isDay = true) => {
    const svg = svgEl('svg', { viewBox: '0 0 64 64', fill: 'none' });

    const addSun = (cx = 32, cy = 32, r = 11) => {
      svg.appendChild(svgEl('circle', { cx, cy, r, fill: '#fbbf24' }));
      const rays = [
        [cx, cy - r - 7, cx, cy - r - 3],
        [cx, cy + r + 3, cx, cy + r + 7],
        [cx - r - 7, cy, cx - r - 3, cy],
        [cx + r + 3, cy, cx + r + 7, cy],
        [cx - r - 4, cy - r - 4, cx - r - 1.5, cy - r - 1.5],
        [cx + r + 1.5, cy + r + 1.5, cx + r + 4, cy + r + 4],
        [cx + r + 1.5, cy - r - 1.5, cx + r + 4, cy - r - 4],
        [cx - r - 4, cy + r + 4, cx - r - 1.5, cy + r + 1.5]
      ];
      rays.forEach(([x1, y1, x2, y2]) => {
        svg.appendChild(
          svgEl('line', {
            x1,
            y1,
            x2,
            y2,
            stroke: '#fbbf24',
            'stroke-width': 2.8,
            'stroke-linecap': 'round'
          })
        );
      });
    };

    const addMoon = (shiftX = 0, shiftY = 0) => {
      svg.appendChild(
        svgEl('path', {
          d: `M${40 + shiftX} ${18 + shiftY}a14 14 0 1 0 10 22 11 11 0 0 1-10-22Z`,
          fill: '#c7d2fe'
        })
      );
    };

    const addCloud = (fill = '#cbd5e1', yOffset = 0) => {
      svg.appendChild(
        svgEl('path', {
          d: `M19 ${46 + yOffset}h27a9 9 0 0 0 1.4-17.9 12.5 12.5 0 0 0-24.2-2.6A9.5 9.5 0 0 0 19 ${46 + yOffset}Z`,
          fill
        })
      );
    };

    if (iconType === 'clear') {
      if (isDay) addSun(32, 32, 12);
      else addMoon(-4, 2);
      return svg;
    }

    if (iconType === 'mainly-clear' || iconType === 'partly-cloudy') {
      if (isDay) addSun(23, 24, 8.5);
      else addMoon(-12, -4);
      addCloud('#e2e8f0', 4);
      return svg;
    }

    if (iconType === 'cloudy') {
      addCloud('#94a3b8', -3);
      addCloud('#cbd5e1', 3);
      return svg;
    }

    if (iconType === 'fog') {
      addCloud('#cbd5e1', -4);
      [48, 54].forEach((y, idx) => {
        svg.appendChild(
          svgEl('line', {
            x1: 14 + idx * 4,
            y1: y,
            x2: 50 - idx * 4,
            y2: y,
            stroke: '#94a3b8',
            'stroke-width': 3,
            'stroke-linecap': 'round'
          })
        );
      });
      return svg;
    }

    if (iconType === 'drizzle' || iconType === 'rain') {
      addCloud('#cbd5e1', -4);
      const drops = iconType === 'drizzle' ? [24, 34, 42] : [21, 31, 41];
      const len = iconType === 'drizzle' ? 6 : 9;
      drops.forEach((x, idx) => {
        const y1 = 46 + (idx % 2) * 2;
        svg.appendChild(
          svgEl('line', {
            x1: x,
            y1,
            x2: x - 2.5,
            y2: y1 + len,
            stroke: '#38bdf8',
            'stroke-width': 3,
            'stroke-linecap': 'round'
          })
        );
      });
      return svg;
    }

    if (iconType === 'snow') {
      addCloud('#e2e8f0', -4);
      [
        [23, 49],
        [33, 52],
        [43, 48]
      ].forEach(([cx, cy]) => {
        svg.appendChild(svgEl('circle', { cx, cy, r: 2.5, fill: '#bae6fd' }));
      });
      return svg;
    }

    if (iconType === 'thunder') {
      addCloud('#94a3b8', -5);
      svg.appendChild(
        svgEl('path', {
          d: 'M34 42l-5 9h6l-3 9 9-12h-6l4-6h-5Z',
          fill: '#fbbf24'
        })
      );
      return svg;
    }

    addCloud('#cbd5e1', 0);
    return svg;
  };

  /**
   * Builds a compact sun or moon icon for the Day/Night badge.
   */
  const createCycleBadgeIcon = (isDay) => {
    const svg = svgEl('svg', {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });
    if (isDay) {
      svg.appendChild(svgEl('circle', { cx: 12, cy: 12, r: 4 }));
      svg.appendChild(
        svgEl('path', {
          d: 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41'
        })
      );
    } else {
      svg.appendChild(
        svgEl('path', { d: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' })
      );
    }
    return svg;
  };

  /**
   * LocalStorage helpers with safe fallback.
   */
  const readSavedCity = () => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved && saved.trim() ? saved.trim() : null;
    } catch {
      return null;
    }
  };

  const saveCity = (cityLabel) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, cityLabel);
      if (storageStatusEl) {
        storageStatusEl.textContent = `Last searched city saved: ${cityLabel}`;
      }
    } catch {
      if (storageStatusEl) {
        storageStatusEl.textContent = 'LocalStorage unavailable in this browser session.';
      }
    }
  };

  /**
   * Manages visible view states across Loading, Content, Error, and Empty.
   */
  const setViewState = (state) => {
    loadingState.hidden = state !== 'loading';
    weatherContent.hidden = state !== 'content';
    errorState.hidden = state !== 'error';
    emptyState.hidden = state !== 'empty';

    const loading = state === 'loading';
    isFetching = loading;
    searchBtn.disabled = loading;
    refreshBtn.disabled = loading;
    refreshBtn.classList.toggle('is-spinning', loading);
  };

  const showValidationError = (message) => {
    if (!searchValidation) return;
    searchValidation.textContent = message;
    searchValidation.hidden = false;
    searchField?.classList.add('is-invalid');
  };

  const clearValidationError = () => {
    if (!searchValidation) return;
    searchValidation.textContent = '';
    searchValidation.hidden = true;
    searchField?.classList.remove('is-invalid');
  };

  /**
   * Geocoding API call: resolves city query to coordinates and metadata.
   */
  const fetchCityCoordinates = async (cityQuery) => {
    const queryCity = async (term) => {
      const url = `${GEOCODING_API}?name=${encodeURIComponent(term)}&count=1&language=en&format=json`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Geocoding service responded with status ${response.status}.`);
      }
      const data = await response.json();
      return Array.isArray(data.results) && data.results.length > 0 ? data.results[0] : null;
    };

    let match = await queryCity(cityQuery);
    // Fallback: if user typed "City, State" and exact string had no hits, try the city name segment
    if (!match && cityQuery.includes(',')) {
      const primaryPart = cityQuery.split(',')[0].trim();
      if (primaryPart) {
        match = await queryCity(primaryPart);
      }
    }

    if (!match) {
      const err = new Error(`Could not find any location matching "${cityQuery}".`);
      err.isNotFound = true;
      throw err;
    }

    return match;
  };

  /**
   * Forecast API call: retrieves current weather and 5-day daily outlook.
   */
  const fetchWeatherForecast = async (latitude, longitude) => {
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current:
        'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min',
      timezone: 'auto',
      forecast_days: '5'
    });

    const response = await fetch(`${FORECAST_API}?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`Weather forecast service responded with status ${response.status}.`);
    }

    const data = await response.json();
    if (!data.current || !data.daily || !Array.isArray(data.daily.time)) {
      throw new Error('Received an incomplete weather response from Open-Meteo.');
    }

    return data;
  };

  /**
   * Formats contextual hints for metrics.
   */
  const getFeelsLikeHint = (actual, feelsLike) => {
    const diff = feelsLike - actual;
    if (diff >= 2) return 'Feels warmer due to humidity';
    if (diff <= -2) return 'Feels cooler with breeze';
    return 'Close to actual air temp';
  };

  const getHumidityHint = (humidity) => {
    if (humidity < 30) return 'Dry air conditions';
    if (humidity <= 60) return 'Comfortable moisture level';
    return 'High moisture / humid';
  };

  const getWindHint = (speed) => {
    if (speed < 6) return 'Calm to light air';
    if (speed < 20) return 'Gentle to moderate breeze';
    if (speed < 38) return 'Fresh gusty wind';
    return 'Strong wind advisory';
  };

  const formatObservationTime = (isoTime) => {
    if (!isoTime) return 'Live observation';
    const parsed = new Date(isoTime);
    if (Number.isNaN(parsed.getTime())) return `Observed: ${isoTime}`;
    return `Observed ${parsed.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    })}`;
  };

  const formatDayLabels = (isoDate, index) => {
    const [year, month, day] = isoDate.split('-').map(Number);
    const dateObj = new Date(Date.UTC(year, month - 1, day));
    const dayName =
      index === 0
        ? 'Today'
        : dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    const dateLabel = dateObj.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC'
    });
    return { dayName, dateLabel };
  };

  /**
   * Renders current conditions and 5-day forecast into the DOM safely.
   */
  const renderWeatherDashboard = (location, weatherData) => {
    const { current, daily, timezone } = weatherData;
    const isDay = current.is_day === 1;
    const currentWeather = getWeatherInfo(current.weather_code);

    document.body.dataset.theme = isDay ? 'day' : 'night';

    // Location & badges
    cityNameEl.textContent = location.name;
    const regionParts = [location.admin1, location.country].filter(Boolean);
    cityRegionEl.textContent = regionParts.join(', ') || 'International Location';

    dayNightBadge.classList.toggle('is-night', !isDay);
    dayNightIcon.replaceChildren(createCycleBadgeIcon(isDay));
    dayNightText.textContent = isDay ? 'Daytime' : 'Nighttime';
    updatedTimeEl.textContent = formatObservationTime(current.time);

    // Current temperature & icon
    currentWeatherIconEl.replaceChildren(createWeatherIcon(currentWeather.icon, isDay));
    currentTempEl.textContent = Number(current.temperature_2m).toFixed(1);
    weatherDescEl.textContent = currentWeather.description;

    // Metrics
    const feelsLike = Number(current.apparent_temperature);
    const actualTemp = Number(current.temperature_2m);
    const humidity = Math.max(0, Math.min(100, Math.round(Number(current.relative_humidity_2m))));
    const windSpeed = Number(current.wind_speed_10m);

    feelsLikeEl.textContent = `${feelsLike.toFixed(1)}°C`;
    feelsLikeHintEl.textContent = getFeelsLikeHint(actualTemp, feelsLike);

    humidityEl.textContent = `${humidity}%`;
    humidityFillEl.style.width = `${humidity}%`;
    humidityHintEl.textContent = getHumidityHint(humidity);

    windSpeedEl.textContent = `${windSpeed.toFixed(1)} km/h`;
    windHintEl.textContent = getWindHint(windSpeed);

    cycleStatusEl.textContent = isDay ? 'Day' : 'Night';
    const latLabel = `${Math.abs(location.latitude).toFixed(2)}°${location.latitude >= 0 ? 'N' : 'S'}`;
    const lonLabel = `${Math.abs(location.longitude).toFixed(2)}°${location.longitude >= 0 ? 'E' : 'W'}`;
    locationCoordsEl.textContent = `${latLabel}, ${lonLabel}`;

    forecastTimezoneEl.textContent = timezone ? `Timezone: ${timezone}` : 'Local timezone';

    // 5-Day Forecast Cards
    const minTemps = daily.temperature_2m_min.map(Number);
    const maxTemps = daily.temperature_2m_max.map(Number);
    const overallMin = Math.min(...minTemps);
    const overallMax = Math.max(...maxTemps);
    const tempSpan = Math.max(1, overallMax - overallMin);

    const fragment = document.createDocumentFragment();
    const totalDays = Math.min(5, daily.time.length);

    for (let i = 0; i < totalDays; i += 1) {
      const { dayName, dateLabel } = formatDayLabels(daily.time[i], i);
      const dayWeather = getWeatherInfo(daily.weather_code[i]);
      const low = minTemps[i];
      const high = maxTemps[i];

      const card = document.createElement('article');
      card.className = 'forecast-card';

      const head = document.createElement('div');
      head.className = 'forecast-card__head';

      const dayHeading = document.createElement('h3');
      dayHeading.className = 'forecast-card__day';
      dayHeading.textContent = dayName;

      const dateSpan = document.createElement('span');
      dateSpan.className = 'forecast-card__date';
      dateSpan.textContent = dateLabel;

      head.append(dayHeading, dateSpan);

      const body = document.createElement('div');
      body.className = 'forecast-card__body';

      const iconWrap = document.createElement('div');
      iconWrap.className = 'forecast-card__icon';
      iconWrap.setAttribute('aria-hidden', 'true');
      iconWrap.appendChild(createWeatherIcon(dayWeather.icon, true));

      const desc = document.createElement('p');
      desc.className = 'forecast-card__desc';
      desc.textContent = dayWeather.description;

      body.append(iconWrap, desc);

      const tempsWrap = document.createElement('div');
      tempsWrap.className = 'forecast-card__temps';

      const minMaxRow = document.createElement('div');
      minMaxRow.className = 'temp-minmax';

      const lowSpan = document.createElement('span');
      lowSpan.className = 'temp-minmax__low';
      lowSpan.textContent = `${low.toFixed(1)}°`;

      const highSpan = document.createElement('span');
      highSpan.className = 'temp-minmax__high';
      highSpan.textContent = `${high.toFixed(1)}°`;

      minMaxRow.append(lowSpan, highSpan);

      const track = document.createElement('div');
      track.className = 'temp-range-track';
      track.setAttribute('aria-hidden', 'true');

      const fill = document.createElement('span');
      fill.className = 'temp-range-fill';
      const leftPct = ((low - overallMin) / tempSpan) * 100;
      const widthPct = Math.max(12, ((high - low) / tempSpan) * 100);
      fill.style.left = `${leftPct.toFixed(1)}%`;
      fill.style.width = `${Math.min(100 - leftPct, widthPct).toFixed(1)}%`;

      track.appendChild(fill);
      tempsWrap.append(minMaxRow, track);

      card.append(head, body, tempsWrap);
      fragment.appendChild(card);
    }

    forecastGridEl.replaceChildren(fragment);
  };

  /**
   * Orchestrates Geocoding -> Forecast fetch and updates UI states.
   */
  const loadCityWeather = async (cityQuery) => {
    const trimmed = cityQuery.trim();
    if (!trimmed || isFetching) return;

    lastAttemptedQuery = trimmed;
    clearValidationError();
    loadingMessage.textContent = `Fetching live weather for ${trimmed}...`;
    setViewState('loading');

    try {
      const location = await fetchCityCoordinates(trimmed);
      const weatherData = await fetchWeatherForecast(location.latitude, location.longitude);

      const secondaryLabel =
        location.admin1 && location.admin1 !== location.name
          ? location.admin1
          : location.country;
      const displayLabel = [location.name, secondaryLabel].filter(Boolean).join(', ');
      activeQuery = displayLabel || location.name;
      saveCity(activeQuery);

      renderWeatherDashboard(location, weatherData);
      setViewState('content');
    } catch (error) {
      errorTitle.textContent = error.isNotFound ? 'City not found' : 'Weather service unavailable';
      errorDescription.textContent =
        error.message || 'An unexpected network error occurred while fetching weather data.';
      setViewState('error');
    }
  };

  // Event Listeners
  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const rawValue = cityInput.value.trim();

    if (!rawValue) {
      showValidationError('Please enter a city name before searching.');
      cityInput.focus();
      return;
    }

    loadCityWeather(rawValue);
  });

  cityInput.addEventListener('input', () => {
    if (cityInput.value.trim()) {
      clearValidationError();
    }
  });

  refreshBtn.addEventListener('click', () => {
    const target = activeQuery || DEFAULT_CITY;
    loadCityWeather(target);
  });

  clearBtn.addEventListener('click', () => {
    cityInput.value = '';
    clearValidationError();
    setViewState('empty');
  });

  errorRetryBtn.addEventListener('click', () => {
    loadCityWeather(lastAttemptedQuery || DEFAULT_CITY);
  });

  errorDefaultBtn.addEventListener('click', () => {
    cityInput.value = '';
    clearValidationError();
    loadCityWeather(DEFAULT_CITY);
  });

  emptyDefaultBtn.addEventListener('click', () => {
    cityInput.value = '';
    clearValidationError();
    loadCityWeather(DEFAULT_CITY);
  });

  // Initial Load: restore saved city from LocalStorage or default to Vijayawada
  const initialCity = readSavedCity() || DEFAULT_CITY;
  loadCityWeather(initialCity);
})();

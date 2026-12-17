# SkyPulse — Live Weather Dashboard

## Project Overview

**SkyPulse** is a responsive, real-time weather dashboard built for the InternCircle Frontend/Web Development internship project. It fetches live meteorological observations and five-day forecasts by resolving any city name into geographic coordinates via the Open-Meteo Geocoding API and retrieving current and daily weather metrics from the Open-Meteo Forecast API.

## Features

- **City Search & Validation**: Search any city worldwide using the **Search** button or the `Enter` key, with inline validation for empty input and clear error messages for unknown locations.
- **Live Current Weather**: Displays city name, region/country, current temperature (`°C`), mapped weather description, dynamic day/night SVG weather icon, feels-like temperature, relative humidity bar, wind speed (`km/h`), coordinates, and day/night cycle status.
- **5-Day Daily Forecast**: Displays five upcoming days with custom weather icons, weather descriptions, daily min/max temperatures, and scaled temperature range indicators.
- **Persistence & Refresh**: Defaults to **Vijayawada, Andhra Pradesh**, persists the last searched city in `localStorage`, and includes one-click live refresh and clear controls.
- **UI States & Accessibility**: Dedicated loading skeleton, error recovery card, and empty state views, plus responsive layouts (`360px`, `768px`, `1280px`), visible keyboard focus rings, and `prefers-reduced-motion` support.

## Technologies

- **HTML5** (semantic landmarks and accessible live regions)
- **CSS3** (CSS Grid, Flexbox, Custom Properties, glassmorphism, keyframe animations, media queries)
- **Vanilla JavaScript (ES6+)** (Fetch API, `async/await`, `try/catch` error handling, safe DOM manipulation without `innerHTML`, `localStorage`)
- **Open-Meteo Geocoding API** & **Open-Meteo Forecast API**

## API Information

1. **Geocoding API**
   `https://geocoding-api.open-meteo.com/v1/search?name={city}&count=1&language=en&format=json`
2. **Weather Forecast API**
   `https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`

All displayed weather data is fetched live from Open-Meteo with no API keys required.

## Project Structure

```text
C:\xampp\htdocs\weather dashboard\
├── index.html   # Semantic dashboard layout and state containers
├── style.css    # Atmospheric theme, glassmorphic cards, skeletons, responsive breakpoints
├── script.js    # Open-Meteo fetch logic, WMO code mapping, safe DOM rendering, LocalStorage
├── README.md    # Project documentation and local run instructions
└── .gitignore   # Excludes OS, editor, log, cache, and environment files
```

## Running Locally

### Option 1: Using XAMPP
1. Open the **XAMPP Control Panel** and click **Start** next to **Apache**.
2. Open a web browser and visit:
   ```
   http://localhost/weather%20dashboard/
   ```

### Option 2: Direct Browser Preview
Open `C:\xampp\htdocs\weather dashboard\index.html` directly in any modern browser (an internet connection is required for live Open-Meteo API requests).

## Attribution

Weather and geocoding data provided by [Open-Meteo](https://open-meteo.com/).

export class WeatherService {
    constructor() {
        this.currentWeather = {
            clouds: 0,
            visibility: 40000, // Default clear
            rain: false,
            windSpeed: 0,
            windDeg: 0,
            temperature: 15
        };
        this.lastUpdate = 0;
        this.updateInterval = 60000 * 10; // 10 minutes
    }

    async fetchLocalWeather(lat, lon) {
        // Throttle
        if (Date.now() - this.lastUpdate < this.updateInterval) return this.currentWeather;

        try {
            // Using Open-Meteo (No API Key required)
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=visibility,cloudcover`;
            const res = await fetch(url);
            const data = await res.json();

            if (data.current_weather) {
                const w = data.current_weather;
                const code = w.weathercode;

                // Map WMO codes to simple states
                const isRain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82);

                // Estimate visibility from cloud cover if direct visibility data missing
                // Actually Open-Meteo hourly has visibility in meters
                let vis = 40000;
                if (data.hourly && data.hourly.visibility && data.hourly.visibility.length > 0) {
                    // Pick the current hour roughly
                    const hourIdx = new Date().getHours();
                    vis = data.hourly.visibility[hourIdx] || 40000;
                }

                // Cloud cover
                let clouds = 0;
                if (data.hourly && data.hourly.cloudcover && data.hourly.cloudcover.length > 0) {
                    const hourIdx = new Date().getHours();
                    clouds = data.hourly.cloudcover[hourIdx] || 0;
                }

                this.currentWeather = {
                    clouds: clouds,
                    visibility: vis,
                    rain: isRain,
                    windSpeed: w.windspeed / 3.6, // km/h to m/s
                    windDeg: w.winddirection,
                    temperature: w.temperature
                };
            }

            this.lastUpdate = Date.now();
            return this.currentWeather;

        } catch (e) {
            console.warn("Weather fetch failed", e);
            return this.currentWeather;
        }
    }
}
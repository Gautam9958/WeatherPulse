# WeatherPulse – Historical Weather Dashboard

WeatherPulse is a weather analytics dashboard built with React.js, Redux Toolkit, Node.js, Express.js, and Apache ECharts.

It allows users to explore historical weather data through interactive charts, view weather statistics, filter data by date and location, and export observations as CSV files.

Weather data is provided by the Open-Meteo Historical Weather API.

## Requirements

- Node.js 20 or newer
- npm 9 or newer
- Internet connection

## Setup and Run

**1. Clone the project**

```bash
git clone <your-repository-url>
cd weatherpulse
```

**2. Install dependencies**

```bash
npm install
```

**3. Create the environment file**

```bash
cp server/.env.example server/.env
```

**4. Start the application**

```bash
npm run dev
```

This command starts both the frontend and backend.

**5. Open the application**

Frontend: http://localhost:5173

Backend: http://localhost:4000

API health check: http://localhost:4000/api/health

## Build for Production

To build the frontend:

```bash
npm run build
```

To start the backend:

```bash
npm start
```

## Data Source

Weather data is provided by [Open-Meteo](https://open-meteo.com/) through its [Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api).
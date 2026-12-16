import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { fetchHistoricalWeather } from '../../services/weatherApi';

export const loadWeather = createAsyncThunk(
  'weather/load',
  async (params, { signal, rejectWithValue }) => {
    try {
      return await fetchHistoricalWeather(params, signal);
    } catch (error) {
      const message = error.response?.data?.error
        || (error.code === 'ERR_CANCELED' ? 'Request cancelled.' : null)
        || error.message
        || 'Unable to load weather data.';
      return rejectWithValue(message);
    }
  }
);

const end = new Date(Date.now() - 7 * 86400000);
const today = end.toISOString().slice(0, 10);
const sixMonthsAgo = new Date(end.getTime() - 180 * 86400000)
  .toISOString()
  .slice(0, 10);

const initialState = {
  filters: {
    location: 'Delhi, India',
    latitude: 28.6139,
    longitude: 77.209,
    startDate: sixMonthsAgo,
    endDate: today,
    resolution: 'hourly',
    metrics: ['temperature', 'precipitation', 'wind', 'humidity']
  },
  data: null,
  status: 'idle',
  error: null
};

const weatherSlice = createSlice({
  name: 'weather',
  initialState,
  reducers: {
    setFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    toggleMetric(state, action) {
      const metric = action.payload;
      state.filters.metrics = state.filters.metrics.includes(metric)
        ? state.filters.metrics.filter(item => item !== metric)
        : [...state.filters.metrics, metric];
    }
  },
  extraReducers: builder => builder
    .addCase(loadWeather.pending, state => {
      state.status = 'loading';
      state.error = null;
    })
    .addCase(loadWeather.fulfilled, (state, action) => {
      state.status = 'succeeded';
      state.data = action.payload;
    })
    .addCase(loadWeather.rejected, (state, action) => {
      if (action.meta.aborted) return;
      state.status = 'failed';
      state.error = action.payload || action.error.message;
    })
});

export const { setFilters, toggleMetric } = weatherSlice.actions;
export default weatherSlice.reducer;

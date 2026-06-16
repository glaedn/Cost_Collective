import axios from 'axios';

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

// Remove token from local storage and use this instance instead
// The browser will automatically send the httpOnly cookie

export default instance;

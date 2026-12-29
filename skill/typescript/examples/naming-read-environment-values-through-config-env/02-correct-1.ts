// config/env.ts
if (!import.meta.env.VITE_API_BASE_URL) throw new MissingEnvironmentValueError("VITE_API_BASE_URL");

export const env_api_base_url = import.meta.env.VITE_API_BASE_URL;

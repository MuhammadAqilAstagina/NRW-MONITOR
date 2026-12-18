import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import toastEmitter from "./toastEmitter";

declare module "axios" {
  export interface AxiosRequestConfig {
    metadata?: { retryCount: number };
  }
}

const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

const api = axios.create({
  baseURL: window.__NRW_CONFIG__?.apiUrl || "/api",
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

function delay(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function isNetworkError(error: unknown): boolean {
  if (!error) return false;
  const err = error as AxiosError;
  const code = err.code;
  const status = err.response?.status;
  return (
    code === "ECONNREFUSED" ||
    code === "ECONNABORTED" ||
    code === "ERR_NETWORK" ||
    code === "ENOTFOUND" ||
    code === "ETIMEDOUT" ||
    status === 503
  );
}

function isIdempotentRequest(config: AxiosRequestConfig): boolean {
  const method = (config.method || "get").toLowerCase();
  return method === "get" || method === "head" || method === "options";
}

api.interceptors.request.use(
  async (config) => {
    config.metadata = { retryCount: 0 };
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    if (response.data && typeof response.data === "object" && "success" in response.data) {
      response.data = response.data.data;
    }
    return response;
  },
  async (error) => {
    const config = error.config as InternalAxiosRequestConfig | undefined;

    if (!config || !isIdempotentRequest(config)) {
      return Promise.reject(error);
    }

    config.metadata = config.metadata || { retryCount: 0 };
    const retryCount = config.metadata.retryCount || 0;

    if (retryCount >= MAX_RETRIES) {
      if (retryCount === MAX_RETRIES && isNetworkError(error)) {
        toastEmitter.error("Gagal terhubung ke server, coba lagi nanti.");
      }
      return Promise.reject(error);
    }

    if (isNetworkError(error)) {
      config.metadata.retryCount = retryCount + 1;

      if (retryCount === 0) {
        toastEmitter.warning("Koneksi bermasalah, mencoba ulang...");
      }

      await delay(RETRY_DELAY * (retryCount + 1));

      try {
        const response = await api(config);
        if (retryCount > 0) {
          toastEmitter.success("Koneksi berhasil.");
        }
        return response;
      } catch (retryError) {
        return Promise.reject(retryError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

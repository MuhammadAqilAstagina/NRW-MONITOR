type NRWRuntimeConfig = {
  apiUrl?: string;
  socketUrl?: string;
};

declare global {
  interface Window {
    __NRW_CONFIG__?: NRWRuntimeConfig;
  }
}

export {};

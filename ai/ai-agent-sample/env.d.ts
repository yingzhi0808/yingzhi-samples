declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * DeepSeek API base URL
     */
    DEEPSEEK_BASE_URL: string;

    /**
     * DeepSeek API key for authentication
     */
    DEEPSEEK_API_KEY: string;

    /**
     * Amap Maps API key for map services
     */
    AMAP_MAPS_API_KEY: string;
  }
}

declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * DeepSeek API key for authentication
     */
    DEEPSEEK_API_KEY: string

    /**
     * Zhipu API key for authentication
     */
    ZHIPUAI_API_KEY: string

    /**
     * Dashscope API key for authentication
     */
    DASHSCOPE_API_KEY: string

    /**
     * Amap Maps API key for map services
     */
    AMAP_MAPS_API_KEY: string

    /**
     * Vector dimension
     */
    VECTOR_DIM: string

    /**
     * Milvus 连接地址
     */
    MILVUS_ADDRESS?: string
  }
}

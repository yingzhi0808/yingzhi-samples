export const apps = [
  {
    name: 'backend-project',
    script: './dist/main.js',

    // ===== 实例配置 =====
    instances: 0, // 默认使用所有可用 CPU 核心
    exec_mode: 'cluster', // 使用集群模式实现负载均衡

    // ===== 日志配置 =====
    out_file: './logs/app-out.log', // 标准输出日志
    error_file: './logs/app-error.log', // 错误日志
    merge_logs: true, // 合并集群实例的日志

    // TODO: 不要用这里的环境变量，而是在服务器上设置
    env: {
      NODE_ENV: 'production',
      PORT: '4000',
      LOG_LEVEL: 'info',
      DATABASE_URL: 'postgres://localhost:5432/backend_project_main_prod',
    },

    // ===== 监控与自动重启 =====
    max_memory_restart: '1G', // 内存超过 1G 时重启
    exp_backoff_restart_delay: 1000, // 重启延迟，最大15s
    max_restarts: 10,
    min_uptime: '10s',

    // ===== 优雅启动 =====
    // 等待应用发送 ready 信号后才接收流量
    // 通过 process.send('ready') 发送，确保应用完全初始化
    wait_ready: true,

    // 等待 ready 信号的最长时间 (毫秒)，超时后 PM2 会视为启动失败
    // 给应用充足时间完成数据库连接和资源初始化
    listen_timeout: 20000,

    // ===== 优雅关闭 =====
    // 进程关闭超时时间，超过后 PM2 发送 SIGKILL 强制终止
    // 设为 20 秒，比应用内部超时 (10 秒) 长，作为双重保护机制
    kill_timeout: 20000,
  },
]

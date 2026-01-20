# 健康检查

### 1. 健康检查的核心概念

- **目的 (Why?)**:

  - **可靠性与可用性**: 确保应用及其依赖的关键服务正常运行，能够处理用户请求。
  - **自动故障恢复 (Auto-healing)**: 编排系统（如 Kubernetes）可以根据健康检查结果自动重启不健康的实例。
  - **安全部署**: 在部署新版本时（如蓝绿部署、金丝雀发布），健康检查确保新版本准备好接收流量后才切换。
  - **负载均衡**: 负载均衡器使用健康检查来判断哪些后端实例是健康的，从而只将流量路由到健康实例。

- **健康检查的类型 (Types - 特别是在 Kubernetes 中)**:

  - **存活探针 (Liveness Probe)**:
    - **用途**: 判断应用实例是否**仍在运行但处于不健康状态**，无法恢复（例如，死锁、内部组件崩溃）。
    - **行为**: 如果存活探针失败，Kubernetes 会杀死并重启该容器。
    - **注意**: 存活探针的检查逻辑不应依赖外部服务，因为外部服务故障不应该导致应用被重启。它应该检查应用内部是否卡死。
  - **就绪探针 (Readiness Probe)**:
    - **用途**: 判断应用实例是否**准备好接收和处理新的请求**。应用可能正在运行，但由于某些原因（如正在初始化、依赖服务暂时不可用、自身负载过高）暂时无法处理请求。
    - **行为**: 如果就绪探针失败，Kubernetes (和服务网格、负载均衡器) 会将该实例从服务发现和负载均衡中移除，不再向其发送新的流量，直到它再次变为就绪状态。容器本身不会被重启。
  - **启动探针 (Startup Probe)**:
    - **用途**: 用于那些启动时间较长的应用。它可以禁用存活和就绪探针，直到应用成功启动，从而避免应用因启动慢而被过早杀死或标记为未就绪。
    - **行为**: 只有当启动探针成功后，存活和就绪探针才会开始工作。如果启动探针在配置的 `failureThreshold * periodSeconds` 时间内持续失败，容器将被重启。

- **健康检查的消费者 (Who consumes them?)**:
  - **容器编排平台**: Kubernetes, Docker Swarm, Nomad 等。
  - **负载均衡器**: Nginx, HAProxy, AWS ELB, Google Cloud Load Balancing 等。
  - **监控系统**: Prometheus, Datadog, Zabbix 等，用于告警和可视化。
  - **服务网格**: Istio, Linkerd 等。

### 2. 后端健康检查的最佳实践 (通用)

1.  **保持轻量级 (Keep it Lightweight)**: 健康检查会被频繁调用（可能每隔几秒到几十秒一次），因此检查逻辑必须快速完成，避免给应用带来显著的额外负载。
2.  **明确范围 (Define Scope Clearly)**:
    - **存活探针**: 应只检查应用进程本身是否存活且核心功能未卡死。避免检查外部依赖。
    - **就绪探针**: 可以检查关键外部依赖（如数据库连接、核心外部 API）是否可用，因为这些依赖的故障会导致应用无法正常处理请求。
3.  **幂等性 (Idempotency)**: 健康检查不应该有任何副作用（例如，不应修改数据）。
4.  **安全性 (Security)**:
    - 健康检查端点通常暴露在内部网络，但也应考虑安全性。
    - 避免在响应中泄露过多敏感信息（如详细的错误堆栈、配置信息）。
    - 可以考虑将健康检查端点放在不同的端口，或通过防火墙/网络策略限制访问。
5.  **使用正确的 HTTP 状态码**:
    - `200 OK`: 表示健康。
    - `503 Service Unavailable`: 表示不健康。这是最常用的表示不健康的状态码。其他 5xx 状态码有时也会被使用。
6.  **优雅降级 (Graceful Degradation - 进阶)**: 如果可能，区分致命错误和非致命错误。例如，某个非核心功能依赖的服务不可用，可能不应该让整个应用标记为不健康。但这会增加复杂性。
7.  **异步检查与缓存 (Asynchronous Checks & Caching)**: 对于那些检查起来比较慢的依赖（不推荐，但有时无法避免），可以考虑：
    - 异步执行检查，并缓存最近一次的健康状态，健康检查端点直接返回缓存的状态。
    - 设置合理的超时时间。
8.  **清晰的错误信息 (Clear Error Messages)**: 当不健康时，在响应体中或应用日志中提供足够的信息，帮助快速定位问题。例如，哪个依赖项检查失败了。

### 3. 需要检查的关键指标

#### A. 通用指标 (适用于所有后端应用)

1.  **应用级别响应性**:
    - **指标**: 应用是否能响应一个简单的内部请求。
    - **检查方法**: 通常健康检查端点本身就能验证这一点。
2.  **关键依赖连接与状态**:
    - **数据库**:
      - **指标**: 是否能成功连接数据库，并执行一个简单、快速的查询（如 `SELECT 1` 或 `SHOW STATUS`）。
      - **工具**: `@nestjs/terminus` 提供了如 `TypeOrmHealthIndicator`, `MongooseHealthIndicator` 等。对于 Drizzle ORM，你可能需要自定义。
    - **外部服务/API**:
      - **指标**: 关键的第三方服务（如支付网关、认证服务、核心业务 API）是否可达且能正常响应（通常是 ping 或一个轻量级的状态检查接口）。
      - **工具**: `HttpHealthIndicator` (`@nestjs/terminus`)。
    - **消息队列 (如 RabbitMQ, Kafka)**:
      - **指标**: 是否能成功连接到 Broker。
      - **工具**: 通常需要自定义健康指示器，检查客户端库的连接状态。
    - **缓存 (如 Redis, Memcached)**:
      - **指标**: 是否能成功连接到缓存服务器，并执行简单操作（如 PING）。
      - **工具**: 一些库可能提供健康指示器，否则自定义。
3.  **系统资源 (这些通常也由外部监控系统覆盖，但应用内可以做一些基本检查)**:
    - **磁盘空间**:
      - **指标**: 应用运行所需的磁盘分区是否有足够的可用空间（用于日志、临时文件、数据存储等）。
      - **工具**: `DiskHealthIndicator` (`@nestjs/terminus`)。
    - **内存使用**:
      - **指标**: 应用的堆内存 (Heap) 和常驻集大小 (RSS) 是否在合理范围内，避免 OOM (Out Of Memory) 错误。
      - **工具**: `MemoryHealthIndicator` (`@nestjs/terminus`)。

#### B. Node.js 特定需要关注的指标

Node.js 的单线程异步事件驱动模型使其对某些问题特别敏感。

1.  **事件循环延迟 (Event Loop Lag - ELL)**:
    - **指标**: 事件循环被阻塞的时间。过高的 ELL 表明主线程被长时间计算或同步 I/O 阻塞，导致无法及时处理新请求和事件，严重影响性能和响应性。
    - **检查方法**:
      - 简单检查: 可以通过 `setTimeout` 和实际执行时间的差异来估算。
      - 专用库: 如 `event-loop-lag` npm 包。
      - **在健康检查中的应用**: 可以设置一个阈值，如果 ELL 持续高于此阈值，则认为应用不健康（尤其是在就绪探针中）。
      - **注意**: 频繁、精确地测量 ELL 本身可能也有开销，通常 APM 工具会做得更好。
2.  **活跃句柄数 (Active Handles)**:
    - **指标**: `process._getActiveHandles()` 返回的活跃句柄数量。异常增多可能表示资源泄漏（如未关闭的数据库连接、文件句柄、网络连接）。
    - **检查方法**: 定期检查此数量，如果持续异常高，可能表明有问题。
    - **在健康检查中的应用**: 可以设置一个阈值。
3.  **未捕获的异常 (Uncaught Exceptions) 和未处理的 Promise拒绝 (Unhandled Rejections)**:
    - **指标**: 理想情况下不应发生。如果应用配置为在这些事件发生后优雅退出，那么健康检查（尤其是存活探针）会自然地检测到进程消失。如果应用没有正确处理，可能会进入不稳定状态。
    - **检查方法**: 主要通过全局错误处理和日志记录来监控。健康检查本身难以直接检测一个“即将”发生的未捕获异常。
4.  **内存泄漏**:
    - **指标**: 堆内存持续增长而不下降。
    - **检查方法**: `MemoryHealthIndicator` 可以报告当前的内存使用情况。持续高于某个阈值可能暗示泄漏。更精确的泄漏检测需要使用内存分析工具（如 Chrome DevTools, `heapdump`）。
    - **在健康检查中的应用**: 设定内存使用上限，超过则标记不健康。

### 4. 健康检查的工具

- **应用框架内置/插件**:
  - **`@nestjs/terminus` (NestJS)**: 强烈推荐，提供了丰富的内置指示器和自定义能力。
  - `express-healthcheck` (Express.js): 一个流行的 Express 中间件。
  - 其他框架也常有类似的库或机制。
- **容器与编排平台**:
  - **Kubernetes**: 通过 YAML 配置 `livenessProbe`, `readinessProbe`, `startupProbe`，支持 HTTP GET, TCP Socket, Exec 命令等检查方式。
  - **Docker**: Dockerfile 中的 `HEALTHCHECK` 指令。
- **负载均衡器**:
  - 大都支持配置健康检查端点，定期轮询后端服务。
- **监控与告警系统**:
  - Prometheus + Alertmanager: Prometheus 可以抓取健康检查端点暴露的指标（或直接轮询端点），Alertmanager 根据规则发送告警。
  - Datadog, New Relic, Dynatrace: APM 工具通常会自动发现或允许配置健康检查端点，并提供更深入的应用性能监控。

### 5. 如何处理和响应不同的健康检查结果

| 结果         | HTTP 状态码                            | 响应体 (示例)                                                                                                                                             | 编排器/负载均衡器行为                                                                                                                  | 监控系统行为                                                                         |
| :----------- | :------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- |
| **健康**     | `200 OK`                               | `{"status": "ok"}` 或 `{"status": "UP", "info": {"db": "up", "redis": "up"}, "error": {}}` (Terminus 默认格式)                                            | 继续向该实例发送流量 (就绪探针/LB)；认为实例存活 (存活探针)。                                                                          | 记录为 'UP' 状态。                                                                   |
| **不健康**   | `503 Service Unavailable` (或其他 5xx) | `{"status": "error", "error": {"db": "down", "redis": "up"}, "details": {"db": {"status": "down", "message": "Connection timeout"}}}` (Terminus 默认格式) | **存活探针失败**: 重启容器。<br/>**就绪探针失败**: 停止向该实例发送新流量，直到它恢复健康。<br/>**负载均衡器**: 将实例从可用池中移除。 | 记录为 'DOWN' 状态，根据配置触发告警（例如，发送邮件、Slack 通知、PagerDuty 事件）。 |
| **应用错误** | `500 Internal Server Error`            | 可能包含错误堆栈 (不推荐直接暴露给外部)                                                                                                                   | 通常与 503 处理方式类似，标记为不健康。                                                                                                | 同上。                                                                               |

**关键点**:

- **日志记录**:
  - **成功的检查**: 应用内通常**不需要**记录日志，避免噪音。
  - **失败的检查**: 应用内**务必**记录详细的错误日志，包含哪个指示器失败、具体原因、时间戳、请求 ID (如果适用)等，便于排查。
- **响应体**:
  - `@nestjs/terminus` 默认会返回一个结构化的 JSON，包含整体状态以及各个指示器的状态和可选的详细信息。这是很好的实践。
  - 确保不泄露敏感信息。

### 6. 在 NestJS 中使用 `@nestjs/terminus` 实现健康检查

你的项目已经有了 `HealthModule` 并导入了 `TerminusModule`。下面是如何充实它：

#### a. `health.module.ts` (确保 TerminusModule 已导入)

```typescript
import { HttpModule } from '@nestjs/axios' // 如果要用 HttpHealthIndicator
import { Module } from '@nestjs/common'
import { TerminusModule } from '@nestjs/terminus'
// import { DrizzleModule } from '@/database/drizzle.module'; // 假设你有 Drizzle 模块
// import { DrizzleHealthIndicator } from './drizzle.health'; // 稍后创建自定义指示器

@Module({
  imports: [
    TerminusModule,
    HttpModule, // 提供 HttpService 给 HttpHealthIndicator
    // DrizzleModule, // 如果自定义 Drizzle 指示器需要 Drizzle 实例
  ],
  controllers: [HealthController], // HealthController 我们会修改
  // providers: [DrizzleHealthIndicator], // 如果创建了自定义指示器
})
export class HealthModule {}
```

#### b. `health.controller.ts` (修改后的示例)

```typescript
import * as schema from '@/database/schema' // 假设你的 schema
import { Controller, Get } from '@nestjs/common'
// import { DrizzleHealthIndicator } from './drizzle.health'; // 假设的自定义指示器
import { InjectConnection } from '@nestjs/drizzle-orm' // 假设使用 @nestjs/drizzle-orm
import {
  DiskHealthIndicator,
  HealthCheck,
  HealthCheckService,
  HttpHealthIndicator,
  MemoryHealthIndicator,
  // TypeOrmHealthIndicator, // 如果使用 TypeORM
} from '@nestjs/terminus'
import { PgDatabase } from 'drizzle-orm/pg-core' // 根据你的 Drizzle Driver

@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private http: HttpHealthIndicator,
    private memory: MemoryHealthIndicator,
    private disk: DiskHealthIndicator,
    // private db: TypeOrmHealthIndicator, // 注入 TypeORM 指示器
    // private drizzleIndicator: DrizzleHealthIndicator, // 注入自定义 Drizzle 指示器

    // 如果不创建自定义指示器，而是直接在 Controller 中检查 Drizzle:
    // @InjectConnection() private readonly db: PgDatabase<typeof schema>, // 根据你的 drizzle client 类型
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      // 基本的 HTTP 响应检查 (可选，ping 外部服务)
      () =>
        this.http.pingCheck('nestjs-docs', 'https://docs.nestjs.com', {
          timeout: 800,
        }),

      // 内存检查
      () => this.memory.checkHeap('memory_heap', 250 * 1024 * 1024), // 堆内存不超过 250MB
      () => this.memory.checkRSS('memory_rss', 500 * 1024 * 1024), // RSS 内存不超过 500MB

      // 磁盘空间检查 (检查应用运行的根路径)
      () =>
        this.disk.checkStorage('disk_health', {
          path: '/', // 或应用数据存储的关键路径
          thresholdPercent: 0.75, // 可用空间低于 25% (即已使用超过75%) 则不健康
        }),

      // Drizzle ORM 数据库健康检查 (示例 - 推荐封装为自定义 HealthIndicator)
      // async () => {
      //   try {
      //     await this.db.execute(sql`SELECT 1`); // 假设 db 是注入的 Drizzle 实例, sql 来自 drizzle-orm
      //     return { database: { status: 'up' } };
      //   } catch (e) {
      //     throw new HealthIndicatorResult('database', 'down', { message: e.message });
      //   }
      // },
      // 或者使用自定义指示器
      // () => this.drizzleIndicator.isHealthy('drizzle_db'),

      // 如果使用 TypeORM:
      // () => this.db.pingCheck('database', { timeout: 300 }),
    ])
  }
}
```

#### c. 自定义 Drizzle ORM 健康指示器 (例如: `src/features/health/drizzle.health.ts`)

```typescript
import * as schema from '@/database/schema' // 你的 Drizzle schema
import { Injectable } from '@nestjs/common'
import { InjectConnection } from '@nestjs/drizzle-orm' // 假设你使用了 @nestjs/drizzle-orm 包
import {
  HealthCheckError,
  HealthIndicator,
  HealthIndicatorResult,
} from '@nestjs/terminus'
import { sql } from 'drizzle-orm'
import { PgDatabase } from 'drizzle-orm/pg-core' // 或其他 Drizzle 数据库类型

@Injectable()
export class DrizzleHealthIndicator extends HealthIndicator {
  constructor(
    @InjectConnection() private readonly drizzle: PgDatabase<typeof schema>, // 注入 Drizzle 实例
  ) {
    super()
  }

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    try {
      // 执行一个非常简单的查询来验证连接
      await this.drizzle.execute(sql`SELECT 1`)
      return this.getStatus(key, true)
    } catch (error) {
      // 记录详细错误到应用日志
      // this.logger.error(`Drizzle health check failed for key ${key}`, error.stack);
      const details = { message: error.message }
      throw new HealthCheckError(
        `${key} health check failed`,
        this.getStatus(key, false, details),
      )
    }
  }
}
```

然后你需要在 `HealthModule` 的 `providers` 中注册 `DrizzleHealthIndicator`，并在 `HealthController` 中注入和使用它。

### 7. Node.js/NestJS 生产环境健康检查的额外考量

- **事件循环监控**: 虽然 `@nestjs/terminus` 没有直接的事件循环指示器，但你可以：
  - 自定义一个简单的指示器来估算 ELL。
  - 更推荐使用 APM 工具 (Datadog, New Relic, Prometheus with `prom-client`) 来持续监控 ELL，并根据此指标设置告警。如果 ELL 持续过高，即使 `/health` 端点仍返回 200，应用实际也可能无法良好服务。
- **优雅关闭 (Graceful Shutdown)**:
  - 确保你的 NestJS 应用能正确处理 `SIGTERM` 和 `SIGINT` 信号。
  - 在关闭过程中，应停止接受新请求 (就绪探针应快速失败)，完成正在处理的请求，释放资源（如数据库连接、消息队列消费者）。
  - NestJS 的 `enableShutdownHooks()` 对此有帮助。
  - 在 `onApplicationShutdown` 钩子中，可以改变健康检查的状态或行为。
- **配置阈值**: 内存、磁盘、超时等阈值应通过环境变量或配置文件进行配置，而不是硬编码。
- **异步与超时**: 所有健康检查（尤其是涉及 I/O 的）都应有合理的超时设置。`@nestjs/terminus` 的一些指示器支持 `timeout` 选项。
- **安全性**:
  - **网络层面**: 将健康检查端点限制在内部网络访问（例如，通过 K8s NetworkPolicy，或者云提供商的安全组/防火墙规则）。
  - **信息暴露**: 响应体中不应包含敏感配置或过于详细的内部错误堆栈。`@nestjs/terminus` 默认做得不错。
- **日志级别**: 确保健康检查失败时产生的日志是 `ERROR` 或 `WARN` 级别，以便于筛选和告警。

### 总结

健康检查是一个系统工程，涉及应用本身、基础设施和监控告警。对于 NestJS 应用：

1.  **核心使用 `@nestjs/terminus`**: 它提供了坚实的基础。
2.  **区分存活和就绪**:
    - **存活**: 主要关注应用进程是否崩溃或死锁。可以简单地依赖 `/health` 端点是否能返回 2xx/5xx。
    - **就绪**: 检查所有使应用能够正常处理请求的关键依赖（数据库、核心外部 API、内存、磁盘）。
3.  **检查关键指标**: 数据库连接、外部服务、内存、磁盘是基础。对 Node.js 应用，要特别关注事件循环的健康（虽然这可能更多由 APM 覆盖）。
4.  **合理处理结果**: K8s 或负载均衡器会根据状态码采取行动。应用内部应在失败时记录详细日志。
5.  **持续监控和告警**: 集成监控系统，对健康检查失败和关键指标（如高 ELL、内存泄漏迹象）设置告警。

这是一个复杂但非常值得投入时间去理解和实践的领域。希望这些信息能帮助你入门并在生产环境中构建更可靠的应用！如果你有更具体的问题，随时提出。

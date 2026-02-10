2. 定期清理过期会话、验证码
3. 日志记录可疑活动并提供可疑活动通知
4. 异常登录检测并设置告警（包括异地登录检测）
5. 多设备会话管理
6. 实现扩展登录：
   1. 单点登录
   2. OAuth
   3. 手机验证码登录
   4. WebAuthn
   5. JWT
   6. MFA
7. 测试
   1. 渗透测试
   2. 压力测试：模拟10万并发会话创建
   3. 测试会话验证响应时间（应<50ms）
   4. 检查内存泄漏（特别是使用内存存储时）
8. 安全措施
   1. 速率限制（防止暴力攻击）

集成Swagger

CI 部署

AGENTS.md

增加 skills

增加人机验证
BREACH attack
设置drizzle的logger

环境变量管理

### 5. 账户注销

- 审计日志（关键操作记录）

Cookie的domain有什么用

基础设施安全：

生产环境禁用 ORM 日志

OWASP Top 10 安全风险

sqlc 生成类型安全的 SQL 查询（可选）

PM2启动
pm2 start app.js --name "auth-service" \
--node-args="--require=dotenv/config" \
--env production

使用OWASP ZAP进行安全扫描：

bash
复制
docker run -v $(pwd):/zap/wrk/:rw \
-t owasp/zap2docker-stable zap-baseline.py \
-t https://api.yourdomain.com \
-g gen.conf -r testreport.html

六、分布式系统注意事项
数据库会话表转为持久化存储（灾备）

会话复制策略（根据业务需求选择）

建议配合以下工具进行安全检查：

OWASP ZAP

SQLMap（测试注入漏洞）

Burp Suite

滑动验证码
用户协议

魔法链接防重放攻击

集成真实的邮件服务

使用NTP服务确保所有服务器时钟同步

正确计算IP

对 Session 进行加密和签名

cookie partioned

探讨是否需要返回精确的HTTP状态码

```nginx
error_page 404 = @custom_404;
location @custom_404 {
    default_type application/json;
    return 404 '{"success":false,"code":404,"data":null,"message":"Not Found","error":"Not Found"}';
}
```

实现号码认证服务：
https://help.aliyun.com/zh/pnvs/developer-reference/the-sdk-release-history?spm=a2c4g.11186623.6.554.386517eau11jSe

了解 piscina

了解 tinybench

生产环境下使用PM2进行日志管理
集成阿里云 SLS ARMS 服务、Sentry

使用bun运行应用程序并进行基准测试

生产环境数据库运维最佳实践

在Docker中运行数据库、应用程序

使用Docker Compose部署数据库、应用程序

如何部署跨服务器集群

k8s健康检查

如何读取pm2自身的日志

将项目拆分成微服务并给每个服务选择合适的负载均衡算法

redis 连接池

实现密钥轮换和session轮换

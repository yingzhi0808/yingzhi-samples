# OAuth

OAuth（开放授权）是一种**行业标准的授权协议**，用于在不暴露用户密码的前提下，安全地授予第三方应用对用户资源的有限访问权限。它广泛应用于现代互联网服务的 API 授权和单点登录场景。

## 核心概念

1. **四个关键角色**：

   - 资源所有者（Resource Owner）：用户本人
   - 客户端（Client）：第三方应用
   - 资源服务器（Resource Server）：存储用户数据的服务（如 Google 云端硬盘）
   - 授权服务器（Authorization Server）：颁发令牌的服务

2. **令牌机制**：
   - 访问令牌（Access Token）：短期有效的访问凭证（通常 1 小时）
   - 刷新令牌（Refresh Token）：长期有效的更新凭证（可能数月）

## 典型流程（OAuth 2.0 授权码模式）

```mermaid
sequenceDiagram
    participant User
    participant Client
    participant Auth Server
    participant Resource Server

    User->>Client: 点击「用Google登录」
    Client->>Auth Server: 重定向到授权页面
    User->>Auth Server: 登录并授权
    Auth Server->>Client: 返回授权码
    Client->>Auth Server: 用授权码换取访问令牌
    Auth Server->>Client: 返回访问令牌+刷新令牌
    Client->>Resource Server: 用访问令牌请求数据
```

## 常见应用场景

1. **社交登录**：用 Google/Facebook 账号登录第三方网站
2. **API 访问授权**：允许 Github 应用访问你的仓库
3. **设备授权**：智能电视登录流媒体服务
4. **服务间通信**：微服务架构中的服务认证

## 安全特性

- 令牌代替密码：客户端不接触用户密码
- 细粒度权限控制（scope 机制）
- 短时效令牌 + 令牌吊销机制
- PKCE 扩展防止授权码拦截攻击

## 版本演进

- **OAuth 1.0**：基于数字签名，已基本淘汰
- **OAuth 2.0**（主流版本）：
  - 更简单的实现
  - 支持更多授权模式：
    - 授权码模式（最安全）
    - 隐式模式（SPA 应用）
    - 密码模式（受信任客户端）
    - 客户端凭证模式（服务间认证）

## 最佳实践

1. 始终使用 HTTPS
2. 客户端应存储令牌在安全位置（iOS 钥匙串/Android Keystore）
3. 遵循最小权限原则（只请求必要的 scope）
4. 定期轮换刷新令牌
5. 实现令牌吊销接口

常见实现库：

- Node.js：`passport-oauth2`
- Python：`authlib`
- Java：`Spring Security OAuth2`

注意：OAuth 本身是**授权协议**，若需要身份认证功能，通常需要结合 OpenID Connect 协议使用。

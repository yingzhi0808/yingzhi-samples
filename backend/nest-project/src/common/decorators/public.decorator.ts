import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = Symbol("isPublic");

/**
 * 用于标记某个路由处理程序或整个控制器是公开的，不需要进行认证检查
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

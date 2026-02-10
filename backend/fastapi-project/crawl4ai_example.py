"""Crawl4AI 基本示例

参考文档: https://docs.crawl4ai.com/core/installation/
"""
import asyncio
from crawl4ai import AsyncWebCrawler, BrowserConfig, CrawlerRunConfig


async def main() -> None:
    """基本的爬虫示例"""
    # 浏览器配置
    browser_config = BrowserConfig(
        headless=True,
        verbose=True,
        text_mode=True,
    )

    # 爬虫运行配置
    # DuckDuckGo 搜索结果通过 JS 动态加载，需要等待
    crawl_config = CrawlerRunConfig(
        # 等待搜索结果容器出现
       wait_for="js:() => window.loaded === true",
        remove_overlay_elements=True,
        scan_full_page=True,
        wait_until="domcontentloaded"
    )

    async with AsyncWebCrawler(config=browser_config) as crawler:
        result = await crawler.arun(
            url="https://duckduckgo.com/?q=nodejs&t=h_&ia=web",
            config=crawl_config,
        )

        # 直接打印 result 对象（太长，注释掉）
        # print(result)

        print("=" * 50)
        print("外部链接:")
        print("=" * 50)
        print(result.links["external"]) 

if __name__ == "__main__":
    asyncio.run(main())

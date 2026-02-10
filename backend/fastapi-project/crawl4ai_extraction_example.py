"""Crawl4AI 结构化数据提取示例

使用 JsonCssExtractionStrategy 精确提取搜索结果

参考文档: https://docs.crawl4ai.com/extraction/no-llm-strategies/
"""
import asyncio
import json
from crawl4ai import AsyncWebCrawler, BrowserConfig, CrawlerRunConfig, CacheMode
from crawl4ai import JsonCssExtractionStrategy


async def extract_duckduckgo_results() -> None:
    """提取 DuckDuckGo 搜索结果的结构化数据"""

    # 定义提取 Schema
    # DuckDuckGo 搜索结果在 article 标签中
    # 注意: DuckDuckGo 使用混淆的 class 名称，使用通用选择器
    schema = {
        "name": "DuckDuckGo Search Results",
        "baseSelector": "article",
        "fields": [
            {
                "name": "title",
                "selector": "h2 a",
                "type": "text",
            },
            {
                "name": "url",
                "selector": "h2 a",
                "type": "attribute",
                "attribute": "href",
            },
        ],
    }

    # 创建提取策略
    extraction_strategy = JsonCssExtractionStrategy(schema, verbose=True)

    # 配置爬虫
    browser_config = BrowserConfig(
        headless=True,
        verbose=True,
    )

    crawl_config = CrawlerRunConfig(
        # 等待搜索结果加载
        wait_for="js:() => window.loaded === true",
        remove_overlay_elements=True,
        scan_full_page=True,
        wait_until="domcontentloaded",
        extraction_strategy=extraction_strategy,
    )

    async with AsyncWebCrawler(config=browser_config) as crawler:
        result = await crawler.arun(
            url="https://duckduckgo.com/?q=nodejs&t=h_&ia=web",
            config=crawl_config,
        )

        if not result.success:
            print(f"爬取失败: {result.error_message}")
            return

        # 解析提取的 JSON 数据
        if result.extracted_content:
            data = json.loads(result.extracted_content)
            print(f"\n提取到 {len(data)} 条搜索结果:\n")
            print("=" * 60)
            for i, item in enumerate(data, 1):  # 显示前 5 条
                print(f"\n结果 #{i}")
                print(f"标题: {item.get('title', 'N/A')}")
                print(f"链接: {item.get('url', 'N/A')}")
                print("-" * 60)
        else:
            print("未提取到数据")

    # 创建提取策略
    extraction_strategy = JsonCssExtractionStrategy(schema, verbose=True)

    # 配置爬虫
    browser_config = BrowserConfig(
        headless=True,
        verbose=True,
    )

    crawl_config = CrawlerRunConfig(
        # 等待搜索结果加载
        wait_for="css:.react-results--main",
        delay_before_return_html=2.0,
        cache_mode=CacheMode.BYPASS,
        extraction_strategy=extraction_strategy,
    )

    async with AsyncWebCrawler(config=browser_config) as crawler:
        result = await crawler.arun(
            url="https://duckduckgo.com/?q=nodejs&t=h_&ia=web",
            config=crawl_config,
        )

        if not result.success:
            print(f"爬取失败: {result.error_message}")
            return

        # 解析提取的 JSON 数据
        if result.extracted_content:
            data = json.loads(result.extracted_content)
            print(f"\n提取到 {len(data)} 条搜索结果:\n")
            print("=" * 60)
            for i, item in enumerate(data[:5], 1):  # 显示前 5 条
                print(f"\n结果 #{i}")
                print(f"标题: {item.get('title', 'N/A')}")
                print(f"链接: {item.get('url', 'N/A')}")
                print(f"域名: {item.get('domain', 'N/A')}")
                print(f"摘要: {item.get('snippet', 'N/A')[:100]}...")
                print("-" * 60)
        else:
            print("未提取到数据")


async def extract_with_regex() -> None:
    """使用 RegexExtractionStrategy 提取链接和邮箱"""
    from crawl4ai import RegexExtractionStrategy

    # 提取 URLs 和邮箱
    strategy = RegexExtractionStrategy(
        pattern=RegexExtractionStrategy.Url | RegexExtractionStrategy.Email
    )

    crawl_config = CrawlerRunConfig(
        extraction_strategy=strategy,
    )

    async with AsyncWebCrawler(verbose=True) as crawler:
        result = await crawler.arun(
            url="https://www.example.com",
            config=crawl_config,
        )

        if result.success and result.extracted_content:
            data = json.loads(result.extracted_content)
            print(f"\n提取到 {len(data)} 个链接/邮箱:")
            for item in data[:10]:
                print(f"  {item['label']}: {item['value']}")


async def extract_nested_structure() -> None:
    """示例：提取嵌套结构（电商产品）"""
    from crawl4ai import JsonCssExtractionStrategy

    # 嵌套结构示例 schema
    schema = {
        "name": "E-commerce Products",
        "baseSelector": "div.product-card",
        "baseFields": [
            {"name": "product_id", "type": "attribute", "attribute": "data-id"},
        ],
        "fields": [
            {"name": "name", "selector": "h2.product-name", "type": "text"},
            {"name": "price", "selector": "span.price", "type": "text"},
            {
                "name": "rating",
                "selector": "div.rating",
                "type": "nested",
                "fields": [
                    {"name": "score", "selector": "span.score", "type": "text"},
                    {"name": "count", "selector": "span.count", "type": "text"},
                ],
            },
            {
                "name": "features",
                "selector": "ul.features li",
                "type": "list",
                "fields": [{"name": "feature", "type": "text"}],
            },
        ],
    }

    strategy = JsonCssExtractionStrategy(schema, verbose=True)
    # ... 实际使用时需要提供正确的 URL 和选择器


async def main() -> None:
    """主函数"""
    print("=" * 60)
    print("DuckDuckGo 搜索结果提取")
    print("=" * 60)
    await extract_duckduckgo_results()

    print("\n" + "=" * 60)
    print("正则表达式提取示例")
    print("=" * 60)
    await extract_with_regex()


if __name__ == "__main__":
    asyncio.run(main())

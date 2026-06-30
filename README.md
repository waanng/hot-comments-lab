# Task4 评论热度实验室

本目录把 Task1-Task3 的结果整合为一个可部署到 GitHub Pages 的静态数据产品。

## 产品入口

- `index.html`：评论热度实验室单页数据产品。
- `assets/styles.css`：页面样式。
- `assets/app.js`：交互逻辑、图表渲染和筛选。
- `data/product_data.json`：前端合并数据。
- `docs/design-concept.png`：产品视觉概念图。

## 产品模块

1. 总览：视频信息、评论规模、互动高峰、核心指标。
2. 数据质量：采集完整性、重复值、空文本、时间字段和分析边界。
3. 评论洞察：主题、情绪、关键词、高互动评论样本。
4. 热门预测：高互动评论驱动因素和可解释模型表现。
5. 方法说明：从 Task1-Task3 到 Task4 数据产品的流程说明。

## 数据来源

- Task1：`分析结果codex/Task1/data_diagnostic_summary.json`
- Task2：`分析结果codex/Task2/interaction_heat/`、`text_insights/`、`user_discussion_structure/`
- Task3：`分析结果codex/Task3/driver_comparison.csv`、`interpretable_model_comparison.csv`

## 本地预览

如果直接双击 `index.html` 后浏览器限制本地 JSON 读取，可在本目录启动一个静态服务：

```bash
python3 -m http.server 8088
```

然后访问：

```text
http://localhost:8088/
```

## GitHub Pages 部署

可以把 `Task4` 目录作为一个静态站点发布：

1. 新建 GitHub 仓库。
2. 把 `Task4` 目录下的文件放到仓库根目录。
3. 在仓库设置中打开 Pages。
4. Source 选择 `Deploy from a branch`。
5. Branch 选择 `main`，目录选择 `/root`。

部署后 `index.html` 会作为首页自动打开。

## 注意事项

- 页面是纯静态应用，不需要后端服务。
- 产品中的模型结果适合课程教学和启发式分析，不代表平台官方推荐机制。
- `location` 字段为空，因此产品没有提供地域分析模块。

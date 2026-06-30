const yuan = new Intl.NumberFormat("zh-CN");
const percent = (value) => `${Number(value).toFixed(1)}%`;

let productData;
let activeInsight = "themes";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2200);
}

async function loadData() {
  const response = await fetch("data/product_data.json");
  if (!response.ok) {
    throw new Error("无法加载产品数据");
  }
  productData = await response.json();
  renderAll();
}

function renderAll() {
  renderVideo();
  renderMetrics();
  renderDailyChart();
  renderQuality();
  renderFilters();
  renderInsight();
  renderComments();
  renderDrivers();
  renderModel();
  bindControls();
}

function renderVideo() {
  $("#videoTitle").textContent = `${productData.meta.videoTitle} · ${productData.meta.owner}`;
  $("#videoLink").href = productData.meta.url;
  $("#dateRange").textContent = `${productData.metrics.timeMin.slice(0, 10)} 至 ${productData.metrics.timeMax.slice(0, 10)}`;
}

function renderMetrics() {
  const metrics = [
    ["评论总数", productData.metrics.comments, "与 B站公开视频统计一致"],
    ["一级评论", productData.metrics.rootComments, "楼中楼回复 423 条"],
    ["独立用户", productData.metrics.uniqueUsers, "覆盖讨论参与者"],
    ["高互动占比", `${productData.metrics.hotRate}%`, "互动分位阈值构造"],
    ["累计点赞", productData.metrics.totalLikes, "评论互动基础"],
    ["平均字数", productData.metrics.avgLength, "文本可分析度"],
    ["模型 F1", `${productData.metrics.modelF1}%`, "可解释模型版本"],
    ["ROC-AUC", `${productData.metrics.modelAuc}%`, "教学演示可用"],
  ];

  $("#metricGrid").innerHTML = metrics
    .map(
      ([label, value, note]) => `
        <article class="metric-card">
          <span>${label}</span>
          <strong>${typeof value === "number" ? yuan.format(value) : value}</strong>
          <small>${note}</small>
        </article>
      `,
    )
    .join("");
}

function renderDailyChart() {
  const daily = productData.daily;
  const max = Math.max(...daily.map((item) => item.comments));
  $("#dailyChart").innerHTML = daily
    .map((item, index) => {
      const height = Math.max(3, Math.round((item.comments / max) * 100));
      const peakClass = index < 3 ? " peak" : "";
      return `<span class="spark-bar${peakClass}" style="height:${height}%" data-label="${item.date}: ${item.comments} 条"></span>`;
    })
    .join("");
}

function renderQuality() {
  const quality = productData.quality;
  const checks = [
    ["公开评论数差值", quality.publicCountGap],
    ["评论 ID 重复", quality.duplicateRpid],
    ["完全重复行", quality.exactDuplicates],
    ["无效时间行", quality.invalidTime],
    ["空评论正文", quality.emptyMessage],
    ["楼中楼校验差值", quality.replyGap],
  ];
  $("#qualityList").innerHTML = checks
    .map(([label, value]) => `<dt>${label}</dt><dd>${value}</dd>`)
    .join("");
}

function renderFilters() {
  const themes = ["全部主题", ...new Set(productData.comments.map((item) => item.theme))];
  const sentiments = ["全部情绪", ...new Set(productData.comments.map((item) => item.sentiment))];
  $("#themeFilter").innerHTML = themes.map((item) => `<option>${item}</option>`).join("");
  $("#sentimentFilter").innerHTML = sentiments.map((item) => `<option>${item}</option>`).join("");
}

function renderInsight() {
  const title = $("#insightTitle");
  const subtitle = $("#insightSubtitle");
  let rows = [];
  let valueKey = "interaction_sum";
  let valueFormatter = (value) => yuan.format(Number(value));

  if (activeInsight === "themes") {
    title.textContent = "主题与互动";
    subtitle.textContent = "品牌定位、后排舒适性和价格竞品讨论更容易把评论推向高互动。";
    rows = productData.text.themeStats.slice(0, 10);
  }

  if (activeInsight === "sentiment") {
    title.textContent = "情绪结构";
    subtitle.textContent = "中性评论最多，正向和争议/混合评论构成主要互动解释材料。";
    rows = Object.entries(productData.text.sentimentCounts).map(([theme, count]) => ({
      theme,
      interaction_sum: count,
    }));
  }

  if (activeInsight === "comments") {
    title.textContent = "关键词线索";
    subtitle.textContent = "极氪、领克、混动、舒适和竞品构成评论区的高频表达。";
    rows = productData.text.keywordStats.slice(0, 12).map((item) => ({
      theme: item.keyword,
      interaction_sum: item.comment_count,
    }));
    valueFormatter = (value) => `${yuan.format(Number(value))} 条`;
  }

  const max = Math.max(...rows.map((item) => Number(item[valueKey] || 0)), 1);
  $("#insightCanvas").innerHTML = rows
    .map((item) => {
      const value = Number(item[valueKey] || 0);
      const width = Math.max(2, (value / max) * 100);
      return `
        <div class="bar-row">
          <span class="bar-label">${escapeHtml(item.theme)}</span>
          <span class="bar-track"><span class="bar-fill" style="width:${width}%"></span></span>
          <span class="bar-value">${valueFormatter(value)}</span>
        </div>
      `;
    })
    .join("");
}

function renderComments() {
  const theme = $("#themeFilter").value || "全部主题";
  const sentiment = $("#sentimentFilter").value || "全部情绪";
  const rows = productData.comments
    .filter((item) => theme === "全部主题" || item.theme === theme)
    .filter((item) => sentiment === "全部情绪" || item.sentiment === sentiment)
    .slice(0, 10);

  $("#commentList").innerHTML = rows
    .map(
      (item) => `
        <article class="comment-card">
          <p>${escapeHtml(item.message)}</p>
          <div class="comment-meta">
            <span>${escapeHtml(item.theme)}</span>
            <span>${escapeHtml(item.sentiment)}</span>
            <span>${item.likes} 赞</span>
            <span>${item.replies} 回复</span>
            <span>互动分 ${item.score}</span>
          </div>
        </article>
      `,
    )
    .join("");
}

function renderDrivers() {
  $("#driverList").innerHTML = productData.model.drivers
    .slice(0, 8)
    .map((item) => {
      const lift = Number(item.difference) * 100;
      return `
        <div class="driver-item">
          <div>
            <strong>${escapeHtml(item.feature_label)}</strong>
            <p>有该特征高互动率 ${percent(Number(item.hot_rate_with_feature) * 100)}，无该特征 ${percent(Number(item.hot_rate_without_feature) * 100)}</p>
          </div>
          <span class="driver-score">+${lift.toFixed(1)}pt</span>
        </div>
      `;
    })
    .join("");
}

function renderModel() {
  const best = productData.model.models[0];
  $("#modelScore").innerHTML = `
    <div class="score-cell"><span>最佳模型</span><strong>${escapeHtml(best.model_name)}</strong></div>
    <div class="score-cell"><span>F1</span><strong>${percent(Number(best.f1) * 100)}</strong></div>
    <div class="score-cell"><span>ROC-AUC</span><strong>${percent(Number(best.roc_auc) * 100)}</strong></div>
  `;

  $("#modelTable").innerHTML = [
    `<div class="table-row"><strong>模型</strong><strong>准确率</strong><strong>召回</strong><strong>F1</strong></div>`,
    ...productData.model.models.map(
      (item) => `
        <div class="table-row">
          <strong>${escapeHtml(item.model_name)}</strong>
          <span>${percent(Number(item.accuracy) * 100)}</span>
          <span>${percent(Number(item.recall) * 100)}</span>
          <span>${percent(Number(item.f1) * 100)}</span>
        </div>
      `,
    ),
  ].join("");
}

function bindControls() {
  $$(".segmented button").forEach((button) => {
    button.addEventListener("click", () => {
      $$(".segmented button").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      activeInsight = button.dataset.view;
      renderInsight();
    });
  });

  $("#themeFilter").addEventListener("change", renderComments);
  $("#sentimentFilter").addEventListener("change", renderComments);

  $("#exportSummary").addEventListener("click", () => {
    const summary = [
      "评论热度实验室摘要",
      `视频：${productData.meta.videoTitle}`,
      `评论数：${productData.metrics.comments}`,
      `高互动占比：${productData.metrics.hotRate}%`,
      `峰值日期：${productData.interaction.peakDay.date}`,
      "核心驱动：首周评论、首日评论、品牌定位、车型讨论、后排舒适性",
    ].join("\\n");
    navigator.clipboard
      .writeText(summary)
      .then(() => showToast("摘要已复制，可以粘贴到课程文档或汇报材料。"))
      .catch(() => showToast(summary));
  });
}

loadData().catch((error) => {
  console.error(error);
  document.body.innerHTML = `<main class="product-section"><h1>数据加载失败</h1><p>${escapeHtml(error.message)}</p></main>`;
});

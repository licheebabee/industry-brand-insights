const siteTitle = "行业品牌洞察报告";
const main = document.querySelector("#main");
const params = new URLSearchParams(location.search);
const issueDate = params.get("date");
const caseId = params.get("case");
const isArchive = params.get("view") === "archive";
const dateFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "long", timeZone: "Asia/Shanghai" });
const dayFormat = new Intl.DateTimeFormat("zh-CN", { weekday: "long", timeZone: "Asia/Shanghai" });

const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]);

const fullDate = (date) => dateFormat.format(new Date(date + "T00:00:00+08:00"));
const shortDate = (date) => date.slice(5).replace("-", ".");
const time = (date, display = date) => `<time datetime="${escape(date)}">${escape(display)}</time>`;
const issueUrl = (date) => "?date=" + encodeURIComponent(date);
const caseUrl = (date, id) => issueUrl(date) + "&case=" + encodeURIComponent(id);
const caseAnchor = (id) => "story-" + id;
const caseFragment = (id) => "#" + encodeURIComponent(caseAnchor(id));
const casePositionKey = (date, id) => "case-scroll:" + date + ":" + id;

async function loadJson(path) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error("Could not read " + path);
  return response.json();
}

function external(url, title) {
  return `<a class="external" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(title)}</a>`;
}

function sourceLinks(sources, showDate = false) {
  if (!sources.length) return "";
  return `<div class="source-line">
    <span>来源</span>
    ${sources.map((source) => external(
      source.url, source.name + " · " + source.label + (showDate && source.publishedOn ? "（" + shortDate(source.publishedOn) + "）" : "")
    )).join("")}
  </div>`;
}

function sourceNotes(sources) {
  if (!sources.length) return "";
  return `<div class="sources">${sources.map((source) => {
    const meta = [
      source.publishedOn && "发布 " + time(source.publishedOn, fullDate(source.publishedOn)),
      source.supports && !/^(公开动作、适用范围与物料|报道时间、公开动作与适用范围|发布内容与时间)$/.test(source.supports) && escape(source.supports),
    ].filter(Boolean).join(" · ");
    return `<div>
      ${external(source.url, source.name + " · " + source.label)}
      ${meta ? `<span>${meta}</span>` : ""}
    </div>`;
  }).join("")}</div>`;
}

function selectSources(item, ids) {
  return ids ? ids.map((id) => item.sources.find((source) => source.id === id)).filter(Boolean) : item.sources;
}

function mediaAssets(assets) {
  return Array.isArray(assets) ? assets : assets ? [assets] : [];
}

function media(asset, eager = false) {
  if (!asset) return "";
  const { image, width, height, alt, caption, credit, url, label, openFullImage } = asset;
  const longImage = Boolean(image && url && height >= width * 2.4);
  const thumbnail = image ? `<img src="${escape(image)}" width="${Number(width)}" height="${Number(height)}" alt="${escape(alt)}"
    loading="${eager ? "eager" : "lazy"}"${eager ? ' fetchpriority="high"' : ""}>` : "";
  const photo = image ? `<div class="media-frame${longImage ? " is-long-thumbnail" : ""}" style="--media-ratio: ${Number(width)} / ${Number(height)}">
    ${(openFullImage || longImage) ? `<a class="media-preview" href="${escape(url)}" target="_blank" rel="noopener noreferrer"
      aria-label="${escape(alt)}，查看完整长图（新标签页）">${thumbnail}</a>` : thumbnail}
  </div>` : "";
  const shape = image && height > width ? " is-portrait" : "";
  return `<figure class="media${shape}"${image ? "" : " data-missing"}>
    ${photo}
    <figcaption class="media-credit">
      ${photo ? `<span>${escape(caption + " · " + credit)}</span>` : ""}
      ${external(url, longImage ? "查看完整长图" : label)}
    </figcaption>
  </figure>`;
}

function mediaGallery(assets, eager = false, layout) {
  const photos = mediaAssets(assets);
  if (!photos.length) return "";
  return `<div class="media-group${photos.length > 1 ? " is-paired" : ""}${layout === "stacked" ? " is-stacked" : ""}">
    ${photos.map((asset, index) => media(asset, eager && index === 0)).join("")}
  </div>`;
}

function eyebrow(item, lead = false) {
  return `<p class="eyebrow">
    ${lead ? '<span class="lead-marker">头条</span>' : ""}
    <span>${escape(item.brand)} · ${escape(item.category)}</span>
  </p>`;
}

function publicationDates(sources) {
  return [...new Set(sources.map((source) => source.publishedOn).filter(Boolean))];
}

function storyDates(item, dates) {
  const releases = dates.map((date) => time(date, shortDate(date))).join(" / ");
  return `<p class="item-meta">
    <span>事件 ${time(item.eventDate, shortDate(item.eventDate))}</span>
    ${releases ? `<span>来源发布 ${releases}</span>` : ""}
  </p>`;
}

function storyMeta(item) {
  const sources = selectSources(item, item.summarySources);
  const dates = publicationDates(sources);
  return `<div class="story-meta">${storyDates(item, dates)}${sourceLinks(sources, dates.length > 1)}</div>`;
}

function summary(item, isCross = false) {
  return `<div class="read-copy">
    <p>${escape(item.facts)}</p>
    ${isCross ? `<p><span class="copy-label">营销与品牌启发</span>${escape(item.why)}</p>` : ""}
  </div>`;
}

function publicationDate(coverageDate) {
  const nextDay = new Date(coverageDate + "T00:00:00Z");
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  return nextDay.toISOString().slice(0, 10);
}

function issuePicker(activeDate, dates) {
  return `<details class="issue-picker">
    <summary>切换日期</summary>
    <div class="issue-menu" aria-label="已收录日报日期">
      ${dates.map((date) => `<a href="${issueUrl(date)}"${date === activeDate ? ' aria-current="date"' : ""}>
        ${time(publicationDate(date), fullDate(publicationDate(date)))}${date === activeDate ? '<span class="issue-current">当前</span>' : ""}
      </a>`).join("")}
    </div>
  </details>`;
}

function masthead(issue, dates, edition) {
  const date = publicationDate(issue.date);
  const [, month, day] = date.split("-");
  const monthDay = `${Number(month)}月${Number(day)}日`;
  const weekday = dayFormat.format(new Date(date + "T00:00:00+08:00"));
  return `${edition ? '<nav class="breadcrumbs edition-breadcrumbs" aria-label="当前位置"><a href="./">日报首页</a><span aria-hidden="true">/</span><span>日报全文</span></nav>' : ""}
    <div class="masthead">
      <h1 class="masthead-title">${siteTitle}</h1>
      <div class="masthead-meta">
        <div class="date-block">
          <time class="date-month-day" datetime="${date}" aria-label="刊期${escape(fullDate(date))}">${monthDay}</time>
          <p class="date-caption">${weekday}</p>
          ${issuePicker(issue.date, dates)}
        </div>
        <p class="masthead-context">${edition ? "日报全文" : "汽车品牌 · 传播与经营"}</p>
      </div>
    </div>`;
}

function sectionHeading(title, id, right = "") {
  return `<div class="section-heading"><h2 id="${id}">${escape(title)}</h2>${right ? `<span class="section-meta">${escape(right)}</span>` : ""}</div>`;
}

function newsStory(item, date, lead) {
  const href = caseUrl(date, item.id);
  const photos = mediaGallery(item.media, lead);
  return `<article id="${escape(caseAnchor(item.id))}" data-case-id="${escape(item.id)}" class="news-story${lead ? " lead" : ""}${photos ? "" : " without-media"}">
    <div class="story-copy">
      ${eyebrow(item, lead)}
      <h3 class="headline"><a href="${href}">${escape(item.title)}</a></h3>
      ${summary(item)}
      ${item.keyPoints?.length ? `<dl class="story-points">
        ${item.keyPoints.map(({ title, text }) => `<div><dt>${escape(title)}</dt><dd>${escape(text)}</dd></div>`).join("")}
      </dl>` : ""}
      ${storyMeta(item)}
      ${lead ? `<a href="${href}" class="cta lead-action">查看完整案例</a>` : ""}
    </div>
    ${photos}
    ${lead ? feedback(item, "h4") : ""}
  </article>`;
}

function feedback(item, headingTag, detail = false) {
  if (!item.feedback) return "";
  const groups = (item.feedback.groups ?? [item.feedback]).map((group) => ({
    ...group,
    visibleEntries: detail ? group.entries.concat(group.detailEntries ?? []) : group.entries,
  }));
  const market = groups.find((group) => group.kind === "market");
  const users = groups.find((group) => group.kind === "users");
  const counts = market && users
    ? `<p class="feedback-counts">市场（媒体）反馈 ${new Set(market.visibleEntries.map((entry) => entry.author)).size} 家 · 用户反馈 ${users.visibleEntries.length} 条</p>`
    : "";
  return `<aside class="feedback" aria-label="用户与市场反馈">
    <${headingTag}>用户与市场反馈</${headingTag}>
    ${counts}
    ${groups.map(({ conclusion, detailConclusion, focus, shortfall, visibleEntries }) => `<div class="feedback-group">
      ${conclusion ? `<p class="feedback-conclusion">${escape(detail && detailConclusion ? detailConclusion : conclusion)}</p>` : ""}
      ${focus ? `<p>${escape(focus)}</p>` : ""}
      <ul class="feedback-posts">
        ${visibleEntries.map((entry) => `<li class="feedback-post">
          ${entry.quote ? `<blockquote>“${escape(entry.quote)}”</blockquote>` : `<p>${escape(entry.text)}</p>`}
          ${entry.scope ? `<span class="feedback-note">${escape(entry.scope)}</span>` : ""}
          ${entry.timing ? `<span class="feedback-note">${escape(entry.timing)}</span>` : ""}
          ${external(entry.url, entry.author + " · " + entry.platform + " · " + (entry.timing ? fullDate(entry.date) : shortDate(entry.date)))}
        </li>`).join("")}
      </ul>
      ${shortfall ? `<p class="feedback-note">${escape(shortfall)}</p>` : ""}
    </div>`).join("")}
    <p class="feedback-note">引述仅代表发帖者个人观点。</p>
  </aside>`;
}

function crossStory(item, date) {
  const photos = mediaGallery(item.media, false, item.mediaLayout);
  return `<article id="${escape(caseAnchor(item.id))}" data-case-id="${escape(item.id)}" class="cross-story${photos ? "" : " without-media"}">
    <div class="cross-copy">
      ${eyebrow(item)}
      <h3 class="headline"><a href="${caseUrl(date, item.id)}">${escape(item.title)}</a></h3>
      ${summary(item, true)}
      ${storyMeta(item)}
    </div>
    ${photos}
  </article>`;
}

function dailyReading(issue) {
  const reading = issue.reading;
  if (!reading) return "";
  const items = new Map([...issue.news, ...issue.cross].map((item) => [item.id, item]));
  return `<section class="section daily-reading" aria-labelledby="daily-reading">
    ${sectionHeading("日报深读", "daily-reading")}
    <div class="reading-body">
      ${reading.points.map((point) => {
        const sources = point.cases.flatMap(({ id, sources }) => {
          const item = items.get(id);
          return item ? selectSources(item, sources) : [];
        });
        return `<article class="reading-point">
          <h3>${escape(point.title)}</h3>
          <p class="read-copy">${escape(point.text)}</p>
          ${sourceLinks(sources)}
        </article>`;
      }).join("")}
    </div>
  </section>`;
}

function issueCases(issue) {
  return [...issue.news, ...issue.cross, ...(issue.archiveOnly ?? [])];
}

function daily(issue, dates, edition) {
  document.title = edition ? fullDate(publicationDate(issue.date)) + "日报｜" + siteTitle : siteTitle;
  return `${masthead(issue, dates, edition)}
    <section class="news-section" aria-labelledby="daily-news">
      ${sectionHeading("今日要闻", "daily-news", (issue.leadCount ? issue.leadCount + " 条头条 · " + (issue.news.length - issue.leadCount) + " 条要闻" : issue.news.length + " 条要闻") + " · 约 " + issue.readMinutes + " 分钟")}
      ${issue.coverageNote ? `<p class="item-meta issue-coverage">${escape(issue.coverageNote)}</p>` : ""}
      <div class="news-list">
        ${issue.news.map((item, index) => newsStory(item, issue.date, index < (issue.leadCount ?? 1))).join("")}
      </div>
    </section>
    ${issue.cross.length ? `<section class="section" aria-labelledby="daily-cross">
      ${sectionHeading("跨界观察", "daily-cross")}
      ${issue.cross.map((item) => crossStory(item, issue.date)).join("")}
    </section>` : ""}
    ${dailyReading(issue)}
    ${edition ? "" : `<div class="issue-footer-link"><a class="text-link" href="${issueUrl(issue.date)}">阅读本期全文</a></div>`}`;
}

function caseSections(item) {
  const sections = (item.sections ?? []).filter(({ title }) => !/^进一步观察(?:$|[｜：:])/u.test(title));
  if (!sections.length) return "";
  return `<section class="case-sections" aria-labelledby="case-sections">
    ${sectionHeading("详细内容", "case-sections")}
    ${sections.map((section) => `<div class="case-section">
      <h3>${escape(section.title)}</h3>
      <div class="read-copy">
        ${(section.paragraphs ?? (section.fact ? [section.fact] : [])).map((paragraph) => `<p>${escape(paragraph)}</p>`).join("")}
      </div>
      ${section.sources ? sourceNotes(selectSources(item, section.sources)) : ""}
    </div>`).join("")}
  </section>`;
}

function smallCaseFeedback(item) {
  return feedback({ ...item, feedback: item.caseFeedback ?? item.feedback }, "h2", true) || `<aside class="feedback" aria-label="用户与市场反馈">
    <h2>用户与市场反馈</h2>
    <p class="feedback-note">本案例暂无可对照的独立媒体报道或已核验的用户原帖。</p>
  </aside>`;
}

function caseDetail(issue, item) {
  const lead = issue.news.slice(0, issue.leadCount ?? 1).some((story) => story.id === item.id);
  const conclusion = item.caseSummary ?? item.why ?? (item.sections ?? [])
    .find(({ title }) => /^(已公布|范围与后续观察|品牌与零售沟通)/u.test(title));
  const closing = typeof conclusion === "string"
    ? [conclusion]
    : conclusion?.paragraphs ?? (conclusion?.fact ? [conclusion.fact] : [item.facts]);
  const illustration = mediaGallery(item.detailMedia || item.media, true, item.mediaLayout);
  document.title = item.title + "｜" + siteTitle;
  return `<nav class="breadcrumbs" aria-label="当前位置">
    <a href="./">日报首页</a><span aria-hidden="true">/</span>
    <span aria-current="page">案例详情</span>
  </nav>
  <article>
    <header class="page-head case-head">
      ${eyebrow(item, lead)}
      <h1 class="page-title">${escape(item.title)}</h1>
      <p class="item-meta"><span>事件 ${time(item.eventDate, fullDate(item.eventDate))}</span><span>所属刊期 ${time(publicationDate(issue.date), fullDate(publicationDate(issue.date)))}</span></p>
      <ul class="topic-list" aria-label="传播议题">${item.topics.map((topic) => `<li>${escape(topic)}</li>`).join("")}</ul>
    </header>
    <div class="article-body${illustration ? " article-summary" : " narrow"}">
      <div>
        ${(item.detailIntro ?? [item.facts]).map(text => `<p class="read-copy">${escape(text)}</p>`).join("")}
        <div class="case-sources">${sourceNotes(item.sources)}</div>
      </div>
      ${illustration}
    </div>
    ${lead ? caseSections(item) : ""}
    ${lead
      ? (item.feedback ? `<div class="article-bottom">${feedback(item, "h2", true)}</div>` : "")
      : `<div class="article-bottom">
          ${smallCaseFeedback(item)}
          <section class="case-summary" aria-labelledby="case-summary">
            ${sectionHeading("总结", "case-summary")}
            ${closing.map((paragraph) => `<p class="read-copy">${escape(paragraph)}</p>`).join("")}
          </section>
        </div>`}
    <div class="article-bottom case-return">
      <a class="cta" href="${issueUrl(issue.date)}${caseFragment(item.id)}">返回 ${shortDate(publicationDate(issue.date))} 日报</a>
      <a class="text-link" href="?view=archive">历史案例库</a>
    </div>
  </article>`;
}

const facets = [
  { key: "brand", label: "品牌", all: "全部品牌", values: (item) => [item.brand] },
  { key: "event", label: "事件日期", all: "全部日期", values: (item) => [item.eventDate], format: fullDate },
  { key: "type", label: "事件类型", all: "全部类型", values: (item) => [item.category] },
  { key: "topic", label: "传播议题", all: "全部议题", values: (item) => item.topics },
];

function archiveRow({ item, date }) {
  const sources = selectSources(item, item.summarySources);
  const multipleDates = publicationDates(sources).length > 1;
  return `<article class="archive-row">
    <div class="archive-identity">
      <p class="eyebrow"><strong>${escape(item.brand)}</strong><span>${escape(item.category)}</span></p>
      ${media(mediaAssets(item.media)[0])}
    </div>
    <div>
      <h2 class="headline"><a href="${caseUrl(date, item.id)}">${escape(item.title)}</a></h2>
      <p class="read-copy">${escape(item.facts)}</p>
      ${sourceLinks(sources, multipleDates)}
      <ul class="topic-list" aria-label="传播议题">${item.topics.map((topic) => `<li>${escape(topic)}</li>`).join("")}</ul>
    </div>
    <div class="item-meta archive-meta">
      <span>事件 ${time(item.eventDate, item.eventDate)}</span>
      <a href="${issueUrl(date)}">${shortDate(publicationDate(date))} 日报全文</a>
    </div>
  </article>`;
}

function archive(issues) {
  document.title = "历史案例库｜" + siteTitle;
  const records = issues.flatMap((issue) => issueCases(issue).map((item) => ({ item, date: issue.date })));
  return `<div class="page-head archive-head">
    <h1 class="page-title">历史案例库</h1>
    <p>${issues.length} 期日报 · ${records.length} 个案例</p>
  </div>
  <div class="filters">
    <form id="archive-filters" aria-label="筛选历史案例">
      ${facets.map((facet) => {
        const values = [...new Set(records.flatMap(({ item }) => facet.values(item)))];
        if (facet.key === "event") values.sort().reverse();
        const current = params.get(facet.key);
        return `<div class="filter-field">
          <label for="filter-${facet.key}">${facet.label}</label>
          <span class="select-wrap">
            <select id="filter-${facet.key}" name="${facet.key}">
              <option value="">${facet.all}</option>
              ${values.map((value) => `<option value="${escape(value)}"${value === current ? " selected" : ""}>${escape(facet.format ? facet.format(value) : value)}</option>`).join("")}
            </select>
          </span>
        </div>`;
      }).join("")}
      <button type="button" class="cta filter-clear">清空筛选</button>
    </form>
  </div>
  <p class="archive-count" id="archive-count" role="status"></p>
  <div id="archive-records"></div>`;
}

function bindArchive(issues) {
  const records = issues.flatMap((issue) => issueCases(issue).map((item) => ({ item, date: issue.date })));
  const form = document.querySelector("#archive-filters");
  const list = document.querySelector("#archive-records");
  const status = document.querySelector("#archive-count");
  const clear = form.querySelector(".filter-clear");
  const selects = [...form.querySelectorAll("select")];

  function update(syncUrl) {
    const selected = new FormData(form);
    const visible = records.filter(({ item }) => facets.every(({ key, values }) => {
      const value = selected.get(key);
      return !value || values(item).includes(value);
    }));
    status.textContent = "显示 " + visible.length + " 个案例";
    list.innerHTML = visible.length ? visible.map(archiveRow).join("") :
      '<div class="empty-state"><p>当前筛选条件下没有案例。</p><button type="button" class="cta" data-reset>查看全部案例</button></div>';
    bindMedia(list);
    selects.forEach((select) => select.classList.toggle("is-selected", Boolean(select.value)));
    clear.disabled = selects.every((select) => !select.value);
    if (syncUrl) {
      const query = new URLSearchParams({ view: "archive" });
      for (const [key, value] of selected) if (value) query.set(key, value);
      history.replaceState(null, "", "?" + query);
    }
  }

  function reset() {
    selects.forEach((select) => { select.value = ""; });
    update(true);
    selects[0].focus();
  }

  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("change", () => update(true));
  clear.addEventListener("click", reset);
  list.addEventListener("click", (event) => { if (event.target.closest("[data-reset]")) reset(); });
  update(false);
}

function bindIssuePicker() {
  const picker = document.querySelector(".issue-picker");
  if (!picker) return;
  document.addEventListener("click", (event) => {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
  });
  picker.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && picker.open) {
      picker.open = false;
      picker.querySelector("summary").focus();
    }
  });
}

function bindCaseReturn(issue) {
  main.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a");
    const card = link?.closest("[data-case-id]");
    const id = card?.dataset.caseId;
    if (!id || link.getAttribute("href") !== caseUrl(issue.date, id)) return;
    try {
      sessionStorage.setItem(casePositionKey(issue.date, id), String(card.getBoundingClientRect().top));
    } catch {
      // Visitors with browser storage disabled can still return to the story anchor.
    }
  });

  const item = issueCases(issue).find(({ id }) => caseFragment(id) === location.hash);
  if (!item) return;
  const card = document.getElementById(caseAnchor(item.id));
  if (!card) return;

  let position = null;
  try {
    const key = casePositionKey(issue.date, item.id);
    position = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
  } catch {
    // Use the anchor when a saved position cannot be read.
  }

  if (position !== null && Number.isFinite(Number(position))) {
    window.scrollBy(0, card.getBoundingClientRect().top - Number(position));
  } else {
    card.scrollIntoView({ block: "start" });
  }
}

function bindMedia(scope = main) {
  for (const img of scope.querySelectorAll(".media img")) {
    function showSourceOnly() {
      const figure = img.closest(".media");
      figure.dataset.missing = "";
      img.closest(".media-frame").hidden = true;
    }
    img.addEventListener("error", showSourceOnly, { once: true });
    if (img.complete && !img.naturalWidth) showSourceOnly();
  }
}

function setFooterDate(date, caption) {
  document.querySelector(".footer-date").innerHTML = `<span class="footer-date-label">${escape(caption)}</span> ${time(date, fullDate(date))}`;
}

function showUnavailable(message) {
  main.innerHTML = `<section class="page-head">
    <h1 class="page-title">${escape(message)}</h1>
    <div class="case-return"><a class="cta" href="./">查看最新一期</a><a class="text-link" href="?view=archive">历史案例库</a></div>
  </section>`;
}

async function render() {
  document.querySelector(isArchive ? "#nav-archive" : "#nav-daily").setAttribute("aria-current", "page");
  try {
    const dates = (await loadJson("./content/issues.json")).dates.sort().reverse();
    const readIssue = (date) => loadJson("./content/" + encodeURIComponent(date) + ".json");
    if (!dates.length) {
      showUnavailable("暂无已发布日报");
    } else if (isArchive) {
      const issues = await Promise.all(dates.map(readIssue));
      main.innerHTML = archive(issues);
      bindArchive(issues);
      setFooterDate(publicationDate(dates[0]), "最新刊期");
    } else if (issueDate && !dates.includes(issueDate)) {
      showUnavailable("该日期暂无日报");
    } else {
      const issue = await readIssue(issueDate || dates[0]);
      setFooterDate(publicationDate(issue.date), "刊期");
      if (caseId) {
        const item = issueCases(issue).find((candidate) => candidate.id === caseId);
        if (item) main.innerHTML = caseDetail(issue, item);
        else showUnavailable("未找到此案例");
      } else {
        main.innerHTML = daily(issue, dates, Boolean(issueDate));
        bindIssuePicker();
      }
      bindMedia();
      if (!caseId) bindCaseReturn(issue);
    }
  } catch (error) {
    console.error(error);
    showUnavailable("日报暂时无法载入");
  } finally {
    main.removeAttribute("aria-busy");
  }
}

render();

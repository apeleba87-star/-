-- PostHog > SQL editor에 붙여 넣어 실험 그룹별 결과를 본다. 방문(세션) 단위.
-- E1: blog_mid_link / blog,  E2: guide_quick / solutions
WITH s AS (
  SELECT
    properties.$session_id AS sid,
    anyIf(properties.variant, event = 'experiment_exposure' AND properties.experiment = 'blog_mid_link') AS variant,
    countIf(event = 'internal_nav' AND properties.from_section = 'blog') AS navs,
    countIf(event = 'internal_nav' AND properties.from_section = 'blog' AND properties.to_section = 'products') AS to_product,
    countIf(event = 'scroll_depth' AND properties.section = 'blog' AND toInt(properties.depth) = 50) AS half,
    dateDiff('second', min(timestamp), max(timestamp)) AS secs
  FROM events
  WHERE timestamp > now() - INTERVAL 60 DAY
  GROUP BY sid
)
SELECT
  variant,
  count() AS sessions,
  round(100 * countIf(navs > 0) / count(), 1) AS nav_pct,
  round(100 * countIf(to_product > 0) / count(), 1) AS product_pct,
  round(100 * countIf(navs > 0 OR secs >= 10) / count(), 1) AS engaged_pct,
  round(100 * countIf(half > 0) / count(), 1) AS scroll50_pct
FROM s
WHERE variant IS NOT NULL AND variant != ''
GROUP BY variant

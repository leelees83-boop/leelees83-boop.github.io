#!/usr/bin/env python3
"""한밤사주 서재 빌드: src/*.md (머리말 title·summary·category·date·draft) → <슬러그>.html + index.html
쓰는 법:  python3 saju/build.py   (hanbam-tarot 폴더 어디서 돌려도 됨, 표준 라이브러리만 사용)"""
import html, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")
BASE = "https://leelees83-boop.github.io/hanbam-tarot/saju/"
OG_IMG = "https://leelees83-boop.github.io/hanbam-tarot/assets/share/saju-brand.jpg"
CSS_V = "4"
LIST = "/hanbam-tarot/saju/"
HOME_PRELOAD = '<link rel="preload" as="image" type="image/webp" imagesrcset="/hanbam-tarot/assets/saju/gate/page08-760.webp 760w, /hanbam-tarot/assets/saju/gate/page08-1011.webp 1011w, /hanbam-tarot/assets/saju/gate/page08-2022.webp 2022w" imagesizes="min(100vw,600px)" fetchpriority="high">\n<link rel="preload" as="image" type="image/webp" media="(max-width:719px)" imagesrcset="/hanbam-tarot/assets/saju/main-m-720.webp 720w, /hanbam-tarot/assets/saju/main-m-1200.webp 1200w" imagesizes="100vw">\n<link rel="preload" as="image" type="image/webp" media="(min-width:720px)" imagesrcset="/hanbam-tarot/assets/saju/main-pc-1280.webp 1280w, /hanbam-tarot/assets/saju/main-pc-1920.webp 1920w, /hanbam-tarot/assets/saju/main-pc-2560.webp 2560w" imagesizes="100vw">\n'
ORDER = ["saju-palja-first-step", "saju-five-elements", "saju-ten-gods", "saju-ilju-60", "saju-daeun-seun", "saju-compat", "saju-birth-time-unknown", "saju-terms", "saju-when-to-read", "saju-ilju-01-gapja", "saju-ilju-02-eulchuk", "saju-ilju-03-byeongin", "saju-ilju-04-jeongmyo", "saju-ilju-05-mujin", "saju-ilju-06-gisa", "saju-ilju-07-gyeongo", "saju-ilju-08-sinmi", "saju-ilju-09-imsin", "saju-ilju-10-gyeyu", "saju-ilju-11-gapsul", "saju-ilju-12-eulhae", "saju-ilju-13-byeongja", "saju-ilju-14-jeongchuk", "saju-ilju-15-muin", "saju-ilju-16-gimyo", "saju-ilju-17-gyeongjin", "saju-ilju-18-sinsa", "saju-ilju-19-imo", "saju-ilju-20-gyemi", "saju-ilju-21-gapsin", "saju-ilju-22-eulyu", "saju-ilju-23-byeongsul", "saju-ilju-24-jeonghae", "saju-ilju-25-muja", "saju-ilju-26-gichuk", "saju-ilju-27-gyeongin", "saju-ilju-28-sinmyo", "saju-ilju-29-imjin", "saju-ilju-30-gyesa", "saju-ilju-31-gabo", "saju-ilju-32-eulmi", "saju-ilju-33-byeongsin", "saju-ilju-34-jeongyu", "saju-ilju-35-musul", "saju-ilju-36-gihae", "saju-ilju-37-gyeongja", "saju-ilju-38-sinchuk", "saju-ilju-39-imin", "saju-ilju-40-gyemyo", "saju-ilju-41-gapjin", "saju-ilju-42-eulsa", "saju-ilju-43-byeongo", "saju-ilju-44-jeongmi", "saju-ilju-45-musin", "saju-ilju-46-giyu", "saju-ilju-47-gyeongsul", "saju-ilju-48-sinhae", "saju-ilju-49-imja", "saju-ilju-50-gyechuk", "saju-ilju-51-gapin", "saju-ilju-52-eulmyo", "saju-ilju-53-byeongjin", "saju-ilju-54-jeongsa", "saju-ilju-55-muo", "saju-ilju-56-gimi", "saju-ilju-57-gyeongsin", "saju-ilju-58-sinyu", "saju-ilju-59-imsul", "saju-ilju-60-gyehae"]

def front(text):
    m = re.match(r"^---\s*\n(.*?)\n---\s*\n(.*)$", text, re.S)
    if not m:
        raise ValueError("머리말(--- ... ---)이 없어")
    meta = {}
    for line in m.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip()
    return meta, m.group(2)

def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"\[(.+?)\]\(((?:https?://|/)[^)\s]+)\)", r'<a href="\2">\1</a>', s)
    return s

def md(body):
    """아주 작은 마크다운: ## 제목, - 목록, 빈 줄로 문단, '<'로 시작하는 줄 묶음은 그대로(그림 상자용)"""
    out, para, lst, raw = [], [], [], []
    def flush():
        if para: out.append("<p>" + inline(" ".join(para)) + "</p>"); para.clear()
        if lst: out.append("<ul>" + "".join("<li>" + inline(x) + "</li>" for x in lst) + "</ul>"); lst.clear()
    for line in body.splitlines():
        t = line.strip()
        if raw or t.startswith("<"):
            flush(); raw.append(line)
            if not t: out.append("\n".join(raw[:-1])); raw.clear()
            continue
        if not t: flush(); continue
        if t.startswith("## "): flush(); out.append("<h2>" + inline(t[3:]) + "</h2>"); continue
        if t.startswith("> "): flush(); out.append('<blockquote class="sj-note"><p>' + inline(t[2:]) + "</p></blockquote>"); continue
        if t.startswith("- "): para and flush(); lst.append(t[2:]); continue
        lst and flush(); para.append(t)
    if raw: out.append("\n".join(raw))
    flush()
    return "\n".join(out)

def ld_article(meta, url, site, home):
    import json as _j
    return '<script type="application/ld+json">' + _j.dumps({"@context": "https://schema.org", "@type": "Article", "headline": meta["title"], "description": meta["summary"], "datePublished": meta["date"], "inLanguage": "ko", "mainEntityOfPage": url, "image": OG_IMG, "author": {"@type": "Organization", "name": site, "url": home}, "publisher": {"@type": "Organization", "name": site, "url": home}}, ensure_ascii=False) + '</script>\n'

def head(title, desc, url, kind, extra=""):
    t, d = html.escape(title), html.escape(desc)
    return f'''<!DOCTYPE html>
<html lang="ko" class="sj-room">
<head>
<meta charset="utf-8">
<link rel="preload" href="/hanbam-tarot/assets/fonts/gowun-batang/gb-400-118.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/hanbam-tarot/assets/fonts/gowun-batang/gb-400-119.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/hanbam-tarot/assets/fonts/gowun-batang/gb-700-118.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/hanbam-tarot/assets/fonts/gowun-batang.css?v=1">
<link rel="canonical" href="{url}">
<script>document.documentElement.classList.add("js")</script>
<meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1, viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{d}">
<meta name="theme-color" content="#FBF5E7">
<meta name="color-scheme" content="light">
<meta property="og:type" content="{kind}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:image" content="{OG_IMG}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:site_name" content="한밤사주"><meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{t}"><meta name="twitter:description" content="{d}"><meta name="twitter:image" content="{OG_IMG}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M16 1c1.2 8.2 6.8 13.8 15 15-8.2 1.2-13.8 6.8-15 15C14.8 22.8 9.2 17.2 1 16 9.2 14.8 14.8 9.2 16 1z' fill='%23111'/%3E%3C/svg%3E">
<link rel="stylesheet" href="/hanbam-tarot/site.css?v=701420dd">
<link rel="preload" href="/hanbam-tarot/assets/fonts/cormorant-garamond-italic-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/hanbam-tarot/assets/fonts/cormorant-garamond-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/hanbam-tarot/brand.css?v=21">
<link rel="stylesheet" href="/hanbam-tarot/saju/saju.css?v={CSS_V}">
<link rel="stylesheet" href="/hanbam-tarot/saju/saju-theme.css?v=3">
<link rel="preload" href="/hanbam-tarot/assets/brand/logo-saju.webp?v=1" as="image" type="image/webp">
{extra}<link rel="apple-touch-icon" href="/hanbam-tarot/icon-192.png">
</head>
<body class="saju">
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="hn"><div class="in"><a class="hn-logo" href="/hanbam-tarot/saju/" aria-label="한밤사주 처음으로"><img src="/hanbam-tarot/assets/brand/logo-saju.webp?v=1" alt="한밤사주" width="622" height="180"></a><nav class="hn-switch" aria-label="한밤타로·한밤사주 전환"><a href="/hanbam-tarot/"><i>한밤</i>타로</a><a href="/hanbam-tarot/saju/" aria-current="page"><i>한밤</i>사주</a></nav><nav class="hn-menu" aria-label="주 메뉴"><a href="/hanbam-tarot/saju/" data-t="shome">홈</a><a href="/hanbam-tarot/saju/#today" data-t="stoday">오늘 운세</a><a href="/hanbam-tarot/saju/seojae.html" data-t="seojae">서재</a><a href="/hanbam-tarot/saju/#me" data-t="sme">내 사주</a><a href="/hanbam-tarot/menu.html?sj=1#my" data-t="my">마이</a></nav><a class="hn-dal" href="/hanbam-tarot/menu.html#shop" aria-label="보유한 달, 달 채우기로 가기"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#3e2f5a"/><path d="M12 3a9 9 0 1 0 0 18 6.6 9 0 0 1 0-18z" fill="#f3dc9a"/></svg><b data-dal>0</b></a></div></header>
<div class="promo"><p data-promo>사주 기초부터 한 편씩, 서재에서<small><a href="/hanbam-tarot/saju/seojae.html">서재 보기</a></small></p></div>
'''

FOOT = '''<footer class="hf"><nav class="hf-links" aria-label="사이트 정보"><a href="/hanbam-tarot/about.html">서비스 소개</a><a href="/hanbam-tarot/terms.html">이용약관</a><a href="/hanbam-tarot/privacy.html">개인정보처리방침</a></nav><p class="hf-c">© 2026 한밤타로 · <span data-footer>하루 한 장, 스스로에게 묻는 시간</span></p></footer>
<script src="/hanbam-tarot/fx.js?v=sj1" defer></script>
<script src="/hanbam-tarot/tabs.js?v=27" defer></script>
</body>
</html>
'''

def kdate(d):
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", d)
    return f"{m.group(1)}년 {int(m.group(2))}월 {int(m.group(3))}일" if m else html.escape(d)

def main():
    posts = []
    for fn in sorted(os.listdir(SRC)):
        if not fn.endswith(".md"):
            continue
        slug = fn[:-3]
        if not re.fullmatch(r"[a-z0-9-]+", slug):
            sys.exit(f"슬러그는 영어 소문자·숫자·-만: {fn}")
        meta, body = front(open(os.path.join(SRC, fn), encoding="utf-8").read())
        for k in ("title", "summary", "category", "date"):
            if not meta.get(k):
                sys.exit(f"{fn}: 머리말에 {k} 가 없어")
        if meta.get("draft", "false").lower() in ("true", "yes", "1"):
            print("건너뜀(draft):", fn)
            continue
        posts.append((meta, slug, body))
    # 읽는 순서: ORDER에 적힌 차례, 없는 글은 그 뒤에 날짜 새것부터
    posts.sort(key=lambda p: p[0]["date"], reverse=True)
    posts.sort(key=lambda p: ORDER.index(p[1]) if p[1] in ORDER else len(ORDER))

    for n, (meta, slug, body) in enumerate(posts):
        nx = posts[(n + 1) % len(posts)] if len(posts) > 1 else None
        nxt = (f'<nav class="sj-next" aria-label="다음에 볼 것"><span>다음에 볼 것</span><a href="{LIST}{nx[1]}.html"><b>{html.escape(nx[0]["title"])}</b><small>{html.escape(nx[0]["summary"])}</small></a></nav>\n') if nx else ""
        url = BASE + slug + ".html"
        page = head(meta["title"] + " · 한밤사주", meta["summary"], url, "article", ld_article(meta, url, "한밤사주", "https://leelees83-boop.github.io/hanbam-tarot/saju/"))
        page += f'''<main id="main" class="sj">
<nav class="sj-crumb" aria-label="위치"><a href="/hanbam-tarot/saju/seojae.html">한밤사주 서재</a><span aria-hidden="true">›</span><span>{html.escape(meta["category"])}</span></nav>
<article class="sj-post">
<header class="sj-h"><p class="sj-cat">{html.escape(meta["category"])}</p><h1>{html.escape(meta["title"])}</h1><p class="sj-sum">{html.escape(meta["summary"])}</p><time datetime="{html.escape(meta["date"])}">{kdate(meta["date"])}</time></header>
<div class="sj-body">
{md(body)}
</div>
</article>
{nxt}<p class="sj-back"><a href="/hanbam-tarot/saju/seojae.html">← 서재로 돌아가기</a></p>
</main>
'''
        open(os.path.join(ROOT, slug + ".html"), "w", encoding="utf-8").write(page + FOOT)
        print("글:", slug + ".html")

    cats = {}
    for meta, slug, _ in posts:
        cats.setdefault(meta["category"], []).append((meta, slug))
    lists = ""
    for cat, items in cats.items():
        if all(m.get("card") for m, _ in items):
            tiles = "".join(f'<li><a href="/hanbam-tarot/saju/{slug}.html"><img src="/hanbam-tarot/assets/saju/cards/{int(m["card"]):02d}.webp" width="480" height="720" alt="" loading="lazy" decoding="async"><b>{html.escape(m.get("name", m["title"]))}</b></a></li>' for m, slug in items)
            lists += f'<section class="sj-sec"><h2>{html.escape(cat)}<small>{len(items)}편</small></h2><ul class="lg-grid">{tiles}</ul></section>\n'
            continue
        cards = "".join(f'<li><a class="sj-card" href="/hanbam-tarot/saju/{slug}.html"><span class="sj-cat">{html.escape(cat)}</span><b>{html.escape(m["title"])}</b><span class="sj-sum">{html.escape(m["summary"])}</span><time datetime="{html.escape(m["date"])}">{kdate(m["date"])}</time></a></li>' for m, slug in items)
        lists += f'<section class="sj-sec"><h2>{html.escape(cat)}<small>{len(items)}편</small></h2><ul class="sj-list">{cards}</ul></section>\n'
    if not lists:
        lists = '<p class="sj-empty">아직 꽂힌 글이 없어.</p>'
    desc = "사주의 기초부터 한 편씩, 밤에 천천히 읽는 한밤사주 글 모음."
    idx = head("한밤사주 서재 · 한밤타로", desc, BASE + "seojae.html", "website")
    idx += f'''<main id="main" class="sj">
<div class="page-h"><p>한밤사주</p><h1>서재</h1><p class="sub">사주를 처음 만나는 밤을 위해, 한 편씩 꽂아 두는 글.</p></div>
{lists}</main>
'''
    open(os.path.join(ROOT, "seojae.html"), "w", encoding="utf-8").write(idx + FOOT)
    print(f"서재 목록: seojae.html ({len(posts)}편)")

    # 사주 홈 (index.html) — 본문은 home-body.html, 서재 글 카드는 읽는 순서 앞 3편
    reads = "".join(f'<a class="sh-read" href="/hanbam-tarot/saju/{slug}.html"><div><span class="sh-cat">{html.escape(m["category"])}</span><b>{html.escape(m["title"])}</b></div></a>' for m, slug, _ in posts[:3])
    READ = f'<section class="sh-sec"><h2>서재에서 읽기<small>사주 글 {len(posts)}편</small></h2><div class="sh-reads">{reads}</div><p class="sh-more"><a href="/hanbam-tarot/saju/seojae.html">서재 전체 보기 →</a></p></section>'
    home = open(os.path.join(ROOT, "home-body.html"), encoding="utf-8").read().replace("{READ}", READ)
    extra = HOME_PRELOAD + '<link rel="stylesheet" href="/hanbam-tarot/saju/saju-home.css?v=5">\n<link rel="stylesheet" href="/hanbam-tarot/saju/saju-flow.css?v=8">\n<link rel="stylesheet" href="/hanbam-tarot/saju/dial.css?v=1">\n<link rel="stylesheet" href="/hanbam-tarot/saju/detail.css?v=2">\n<script src="/hanbam-tarot/tts.js?v=1" defer></script>\n' + ''.join('<link rel="modulepreload" href="/hanbam-tarot/saju/%s">\n' % f for f in ('home-ui.js?v=16', 'dial-ui.js?v=1', 'flow-ui.js?v=10', 'js/saju-menus.js', 'js/saju-engine.js', 'js/saju-luck.js', 'js/saju-extra.js', 'js/saju-60gapja.js', 'js/saju-flow.js', 'js/saju-products.js?v=2', 'js/saju-more.js', 'js/saju-detail.js?v=3', 'js/vendor/manseryeok-2.0.0.esm.js'))
    hp = head("한밤사주 · 아침빛에 펼쳐 보는 사주", "광고 없이 보는 오늘의 운세부터 내 사주, 궁합, 좋은 날까지. 한밤사주 아침빛 서재.", BASE, "website", extra)
    open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(hp + home + FOOT)
    print("사주 홈: index.html")

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""한밤타로 라운지 빌드 (서재 build.py와 같은 구조): src/*.md (머리말 title·summary·category·date·draft) → <슬러그>.html + index.html
쓰는 법:  python3 lounge/build.py   (hanbam-tarot 폴더 어디서 돌려도 됨, 표준 라이브러리만 사용)"""
import html, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")
BASE = "https://leelees83-boop.github.io/hanbam-tarot/lounge/"
OG_IMG = "https://leelees83-boop.github.io/hanbam-tarot/assets/brand/share-v2.jpg"
CSS_V = "2"
LIST = "/hanbam-tarot/lounge/"
ORDER = ["tarot-78-cards", "tarot-major-minor", "tarot-four-suits", "tarot-1-3-7", "tarot-reversed", "tarot-one-card-first", "tarot-yes-no", "tarot-love-questions", "tarot-money-questions", "tarot-work-questions", "tarot-card-00-fool", "tarot-card-01-magician", "tarot-card-02-high-priestess", "tarot-card-03-empress", "tarot-card-04-emperor", "tarot-card-05-hierophant", "tarot-card-06-lovers", "tarot-card-07-chariot", "tarot-card-08-strength", "tarot-card-09-hermit", "tarot-card-10-wheel-of-fortune", "tarot-card-11-justice", "tarot-card-12-hanged-man", "tarot-card-13-death", "tarot-card-14-temperance", "tarot-card-15-devil", "tarot-card-16-tower", "tarot-card-17-star", "tarot-card-18-moon", "tarot-card-19-sun", "tarot-card-20-judgement", "tarot-card-21-world", "tarot-card-22-ace-of-wands", "tarot-card-23-two-of-wands", "tarot-card-24-three-of-wands", "tarot-card-25-four-of-wands", "tarot-card-26-five-of-wands", "tarot-card-27-six-of-wands", "tarot-card-28-seven-of-wands", "tarot-card-29-eight-of-wands", "tarot-card-30-nine-of-wands", "tarot-card-31-ten-of-wands", "tarot-card-32-ace-of-cups", "tarot-card-33-two-of-cups", "tarot-card-34-three-of-cups", "tarot-card-35-four-of-cups", "tarot-card-36-five-of-cups", "tarot-card-37-six-of-cups", "tarot-card-38-seven-of-cups", "tarot-card-39-eight-of-cups", "tarot-card-40-nine-of-cups", "tarot-card-41-ten-of-cups", "tarot-card-42-ace-of-swords", "tarot-card-43-two-of-swords", "tarot-card-44-three-of-swords", "tarot-card-45-four-of-swords", "tarot-card-46-five-of-swords", "tarot-card-47-six-of-swords", "tarot-card-48-seven-of-swords", "tarot-card-49-eight-of-swords", "tarot-card-50-nine-of-swords", "tarot-card-51-ten-of-swords", "tarot-card-52-ace-of-pentacles", "tarot-card-53-two-of-pentacles", "tarot-card-54-three-of-pentacles", "tarot-card-55-four-of-pentacles", "tarot-card-56-five-of-pentacles", "tarot-card-57-six-of-pentacles", "tarot-card-58-seven-of-pentacles", "tarot-card-59-eight-of-pentacles", "tarot-card-60-nine-of-pentacles", "tarot-card-61-ten-of-pentacles", "tarot-card-62-page-of-wands", "tarot-card-63-knight-of-wands", "tarot-card-64-queen-of-wands", "tarot-card-65-king-of-wands", "tarot-card-66-page-of-cups", "tarot-card-67-knight-of-cups", "tarot-card-68-queen-of-cups", "tarot-card-69-king-of-cups", "tarot-card-70-page-of-swords", "tarot-card-71-knight-of-swords", "tarot-card-72-queen-of-swords", "tarot-card-73-king-of-swords", "tarot-card-74-page-of-pentacles", "tarot-card-75-knight-of-pentacles", "tarot-card-76-queen-of-pentacles", "tarot-card-77-king-of-pentacles"]
LG_V = "1"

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
<html lang="ko">
<head>
<meta charset="utf-8">
<link rel="preload" href="/hanbam-tarot/assets/fonts/gowun-batang/gb-400-118.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/hanbam-tarot/assets/fonts/gowun-batang/gb-400-119.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/hanbam-tarot/assets/fonts/gowun-batang/gb-700-118.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/hanbam-tarot/assets/fonts/gowun-batang.css?v=1">
<link rel="canonical" href="{url}">
<script>document.documentElement.classList.add("js")</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{d}">
<meta name="theme-color" content="#1b0f32">
<meta property="og:type" content="{kind}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:image" content="{OG_IMG}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:site_name" content="한밤타로"><meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{t}"><meta name="twitter:description" content="{d}"><meta name="twitter:image" content="{OG_IMG}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M16 1c1.2 8.2 6.8 13.8 15 15-8.2 1.2-13.8 6.8-15 15C14.8 22.8 9.2 17.2 1 16 9.2 14.8 14.8 9.2 16 1z' fill='%23111'/%3E%3C/svg%3E">
<link rel="stylesheet" href="/hanbam-tarot/site.css?v=701420dd">
<link rel="preload" href="/hanbam-tarot/assets/fonts/cormorant-garamond-italic-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/hanbam-tarot/assets/fonts/cormorant-garamond-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/hanbam-tarot/brand.css?v=20">
<link rel="stylesheet" href="/hanbam-tarot/saju/saju.css?v={CSS_V}"><link rel="stylesheet" href="/hanbam-tarot/lounge/lounge.css?v={LG_V}">
{extra}<link rel="apple-touch-icon" href="/hanbam-tarot/icon-192.png">
</head>
<body class="lounge">
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="hn"><div class="in"><a class="hn-logo" href="/hanbam-tarot/" aria-label="한밤타로 처음으로"><img src="/hanbam-tarot/assets/brand/logo.webp?v=2" alt="한밤타로" width="570" height="180"></a><nav class="hn-switch" aria-label="한밤타로·한밤사주 전환"><a href="/hanbam-tarot/" aria-current="page"><i>한밤</i>타로</a><a href="/hanbam-tarot/saju/"><i>한밤</i>사주</a></nav><nav class="hn-menu" aria-label="주 메뉴"><a href="/hanbam-tarot/" data-t="home">홈</a><a href="/hanbam-tarot/menu.html#reading" data-t="draw">카드 뽑기</a><a href="/hanbam-tarot/menu.html#event" data-t="event">이벤트</a><a href="/hanbam-tarot/moon-lake.html" data-t="moon">달빛 호수</a><a href="/hanbam-tarot/menu.html#shop" data-t="fill">달 채우기</a><a href="/hanbam-tarot/menu.html#my" data-t="my">마이</a></nav><a class="hn-dal" href="/hanbam-tarot/menu.html#shop" aria-label="보유한 달, 달 채우기로 가기"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#3e2f5a"/><path d="M12 3a9 9 0 1 0 0 18 6.6 9 0 0 1 0-18z" fill="#f3dc9a"/></svg><b data-dal>0</b></a></div></header>
<div class="promo"><p data-promo>하루 한 장, 가입 없이 무료로<small><a href="/hanbam-tarot/guide.html">이용 안내 보기</a></small></p></div>
'''

FOOT = '''<footer class="hf"><nav class="hf-links" aria-label="사이트 정보"><a href="/hanbam-tarot/about.html">서비스 소개</a><a href="/hanbam-tarot/terms.html">이용약관</a><a href="/hanbam-tarot/privacy.html">개인정보처리방침</a></nav><p class="hf-c">© 2026 한밤타로 · <span data-footer>하루 한 장, 스스로에게 묻는 시간</span></p></footer>
<script src="/hanbam-tarot/fx.js?v=sj1" defer></script>
<script src="/hanbam-tarot/tabs.js?v=23" defer></script>
</body>
</html>
'''

def kdate(d):
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", d)
    return f"{m.group(1)}년 {int(m.group(2))}월 {int(m.group(3))}일" if m else html.escape(d)

def main():
    posts = []
    for fn in sorted(os.listdir(SRC)) if os.path.isdir(SRC) else []:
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
        page = head(meta["title"] + " · 한밤타로 라운지", meta["summary"], url, "article", ld_article(meta, url, "한밤타로", "https://leelees83-boop.github.io/hanbam-tarot/"))
        page += f'''<main id="main" class="sj">
<nav class="sj-crumb" aria-label="위치"><a href="/hanbam-tarot/lounge/">한밤타로 라운지</a><span aria-hidden="true">›</span><span>{html.escape(meta["category"])}</span></nav>
<article class="sj-post">
<header class="sj-h"><p class="sj-cat">{html.escape(meta["category"])}</p><h1>{html.escape(meta["title"])}</h1><p class="sj-sum">{html.escape(meta["summary"])}</p><time datetime="{html.escape(meta["date"])}">{kdate(meta["date"])}</time></header>
<div class="sj-body">
{md(body)}
</div>
</article>
{nxt}<p class="sj-back"><a href="/hanbam-tarot/lounge/">← 라운지로 돌아가기</a></p>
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
            tiles = "".join(f'<li><a href="/hanbam-tarot/lounge/{slug}.html"><img src="/hanbam-tarot/assets/packs/dalbit/t/{int(m["card"])}.webp" width="320" height="480" alt="" loading="lazy" decoding="async"><b>{html.escape(m.get("name", m["title"]))}</b></a></li>' for m, slug in items)
            lists += f'<section class="sj-sec"><h2>{html.escape(cat)}<small>{len(items)}편</small></h2><ul class="lg-grid">{tiles}</ul></section>\n'
            continue
        cards = "".join(f'<li><a class="sj-card" href="/hanbam-tarot/lounge/{slug}.html"><span class="sj-cat">{html.escape(cat)}</span><b>{html.escape(m["title"])}</b><span class="sj-sum">{html.escape(m["summary"])}</span><time datetime="{html.escape(m["date"])}">{kdate(m["date"])}</time></a></li>' for m, slug in items)
        lists += f'<section class="sj-sec"><h2>{html.escape(cat)}<small>{len(items)}편</small></h2><ul class="sj-list">{cards}</ul></section>\n'
    if not lists:
        lists = '<p class="sj-empty">첫 글을 준비하고 있어. 곧 한 편씩 꽂아 둘게.</p>'
    desc = "타로 이야기를 한 편씩, 밤에 천천히 읽는 한밤타로 글 모음."
    idx = head("라운지 · 한밤타로", desc, BASE, "website")
    idx += f'''<main id="main" class="sj">
<div class="page-h"><p>한밤타로</p><h1>라운지</h1><p class="sub">카드 한 장 너머의 이야기, 한 편씩 꽂아 두는 타로 글.</p><p class="lg-count">타로 글 {len(posts)}편 · 카드 {sum(1 for p in posts if p[0].get("card"))}장 풀이</p></div>
{lists}</main>
'''
    open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(idx + FOOT)
    print(f"목록: index.html ({len(posts)}편)")

if __name__ == "__main__":
    main()

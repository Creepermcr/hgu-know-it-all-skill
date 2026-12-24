# -*- coding: utf-8 -*-
"""河北地质大学官方文档归档爬虫。

用法：
  python crawl.py --discover     # 只统计站点/栏目/规模
  python crawl.py                # 全量抓取（增量，按 source_url 去重）
  python crawl.py --limit 300    # 本次最多抓 300 篇（便于分批）

设计：
  - 只抓 hgu.edu.cn 域内通知公告、规章制度、公示、文件下载等官方栏目
  - 输出 official/docs/<host>/<yyyy>/<id>.md + official/manifest.json
  - 附件（pdf/doc/xls/zip，<=10MB）存 official/attachments/<host>/<artid>/
  - 与 content/ 精校条目完全隔离，不参与 Starlight 构建与 AI 导出
"""
import argparse
import concurrent.futures
import hashlib
import html
import json
import os
import re
import subprocess
import sys
import threading
import urllib.parse
from html.parser import HTMLParser

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # official/
REPO = os.path.dirname(BASE)
DOCS = os.path.join(BASE, "docs")
ATT = os.path.join(BASE, "attachments")
MANIFEST = os.path.join(BASE, "manifest.json")
UA = "Mozilla/5.0 (compatible; HGUDocsArchiver/1.0; +https://docs.hgu.life)"
TODAY = "2026-12-24"

BAD_NAME = re.compile(r"查看更多|更多|MORE|more|——|^\s*[+>》]+|信箱|协会|概况|简介|组织机构|现任领导|师资|新闻|动态|统战春秋|视频|图片|扫描|二维码|专题|首页|返回|上一页|下一页", re.I)
GOOD_NAME = re.compile(r"通知|公告|公示|规章|制度|文件|下载|政策|指南|表格|标准|收费|规定|办法|专区|法规|报账|流程|清单|细则|意见|章程|公开|计划|资助|奖惩|公示|制度汇编|资料", re.I)
GOOD_URL = re.compile(r"(tzgg|gggs|gzzd|bgxz|wjxz|zcfg|xxgk|gsgg|fwzn|xzzq|download|wj|zc|tz|gg|zdhb|sfgs|bszn|jgzn|gzzd)", re.I)
INFO_RE = re.compile(r'(?:^|["\'/])info/(\d+)/(\d+)\.htm')
ATTACH_RE = re.compile(r'["\']([^"\']+\.(?:pdf|docx?|xlsx?|pptx?|zip|rar|wps|et|csv))(?:\?[^"\']*)?["\']', re.I)
DATE_RE = re.compile(r'(20\d{2})[-/年.](\d{1,2})[-/月.](\d{1,2})')

_lock = threading.Lock()
_cache = {}


def fetch(url, timeout=15):
    if url in _cache:
        return _cache[url]
    try:
        r = subprocess.run(["curl", "-sL", "--max-time", str(timeout), "-A", UA, url],
                           capture_output=True, timeout=timeout + 3)
        s = r.stdout.decode("utf-8", "ignore")
    except Exception:
        s = ""
    if len(s) > 2000:
        _cache[url] = s
    return s


def clean_text(s):
    s = html.unescape(s)
    s = s.replace("\u3000", " ").replace("\xa0", " ")
    return re.sub(r"[ \t]+", " ", s).strip()


class ContentParser(HTMLParser):
    """提取正文容器（v_news_content / wp_articlecontent / article）的段落与表格。"""
    CONTAINERS = ("v_news_content", "wp_articlecontent", "article-content", "content_body")

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.started = False
        self.depth = 0
        self.parts = []
        self.skip = 0
        self.matched = False

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if not self.started:
            ident = (d.get("id") or "") + " " + (d.get("class") or "")
            if any(k in ident for k in self.CONTAINERS):
                self.started = True
                self.depth = 1
                self.matched = True
            return
        if tag in ("script", "style"):
            self.skip += 1
            return
        if self.skip:
            return
        if tag == "div":
            self.depth += 1
        elif tag in ("p", "h1", "h2", "h3", "h4", "li", "tr"):
            self.parts.append("\n")
        elif tag == "br":
            self.parts.append("\n")
        elif tag in ("td", "th"):
            self.parts.append(" | ")

    def handle_endtag(self, tag):
        if not self.started:
            return
        if tag in ("script", "style"):
            self.skip = max(0, self.skip - 1)
            return
        if self.skip:
            return
        if tag in ("p", "h1", "h2", "h3", "h4", "li", "tr"):
            self.parts.append("\n")
        elif tag == "div":
            self.depth -= 1
            if self.depth <= 0:
                self.started = False

    def handle_data(self, data):
        if self.started and not self.skip:
            self.parts.append(data)


def html_to_lines(s):
    p = ContentParser()
    p.feed(s)
    lines = []
    for raw in "".join(p.parts).splitlines():
        t = clean_text(raw)
        if t and t not in ("|", " | "):
            lines.append(t)
    return lines, p.matched


def load_sites():
    home = fetch("https://www.hgu.edu.cn/zzjg.htm", 20)
    names = {}
    for m in re.finditer(r'<a[^>]+href="(https?://[a-z0-9.-]+\.hgu\.edu\.cn[^"]*)"[^>]*>(.*?)</a>', home, re.S | re.I):
        url = m.group(1).strip()
        name = clean_text(re.sub(r"<[^>]+>", "", m.group(2)))
        if not name:
            continue
        host = urllib.parse.urlparse(url).netloc.lower()
        if host.startswith(("my.", "mail.", "vis.")):
            continue
        names.setdefault(host, []).append(name)
    sites = {}
    for host, options in names.items():
        # 优先取正式机构名（处/部/学院/中心/馆/办公室），而非功能导航名（师资队伍、本科生教育）
        formal = [x for x in options if re.search(r"处|部$|学院|中心|馆|办公室|团委|教学部|研究院|研究所|公司", x)]
        unit = formal[0] if formal else options[0]
        sites[host] = {"host": host, "unit": unit, "url": "https://" + host + "/"}
    sites["www.hgu.edu.cn"] = {"host": "www.hgu.edu.cn", "unit": "河北地质大学", "url": "https://www.hgu.edu.cn/"}
    if "yywhxy.hgu.edu.cn" in sites:
        sites["yywhxy.hgu.edu.cn"]["url"] = "http://yywhxy.hgu.edu.cn/"
    return list(sites.values())


def discover_site(site):
    s = fetch(site["url"], 18)
    if len(s) < 500:
        site["status"] = "unreachable"
        site["cols"] = []
        return site
    site["status"] = "ok"
    cols = {}
    for m in re.finditer(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', s, re.S | re.I):
        u, t = m.group(1).strip(), clean_text(re.sub(r"<[^>]+>", "", m.group(2)))
        if not t or len(t) > 30 or "/info/" in u or BAD_NAME.search(t):
            continue
        if not (GOOD_NAME.search(t) or GOOD_URL.search(u)):
            continue
        full = urllib.parse.urljoin(site["url"], u)
        p = urllib.parse.urlparse(full)
        if p.netloc.lower() != site["host"] or not p.path.endswith(".htm"):
            continue
        if full not in cols:
            cols[full] = t
    # 主站补几个关键栏目
    if site["host"] == "www.hgu.edu.cn":
        for u, t in [("https://www.hgu.edu.cn/index/tzgg.htm", "通知公告"),
                     ("https://www.hgu.edu.cn/xxgk/gzzd.htm", "规章制度"),
                     ("https://www.hgu.edu.cn/xxgk/bgxz.htm", "表格下载")]:
            cols[u] = t
    site["cols"] = [{"url": u, "name": t, "host": site["host"], "unit": site["unit"]} for u, t in cols.items()]
    return site


def probe_col(col):
    s = fetch(col["url"])
    total = 0
    m = re.search(r"共\s*(\d+)\s*条", s)
    if m:
        total = int(m.group(1))
    colname = col["url"].rsplit("/", 1)[-1].replace(".htm", "")
    first_info = len(set(INFO_RE.findall(s)))
    page_urls = {col["url"]}
    # 博达分页区 p_pages 内的链接是当前栏目的分页页（倒序编号：tzgg/6.htm ... tzgg/1.htm）
    seg_m = re.search(r'class="p_pages"[^>]*>(.*?)</div>', s, re.S | re.I)
    seg = seg_m.group(1) if seg_m else ""
    max_k = 0
    for u in re.findall(r'href="([^"]+\.htm)"', seg):
        if "/info/" in u or "info/" in u:
            continue
        full = urllib.parse.urljoin(col["url"], u)
        hm = re.search(re.escape(colname) + r"/(\d+)\.htm$", full)
        if hm:
            max_k = max(max_k, int(hm.group(1)))
            page_urls.add(full)
    # 分页区只显示首尾页码，按倒序编号补齐 1..max_k
    if max_k == 0:
        cp = re.findall(r"createPageHTML\((\d+)\s*,", s)
        if cp:
            max_k = int(cp[0]) - 1
        elif total and first_info:
            max_k = max(0, (total + first_info - 1) // first_info - 1)
    for k in range(1, max_k + 1):
        page_urls.add(urllib.parse.urljoin(col["url"], f"{colname}/{k}.htm"))
    col["page_urls"] = [col["url"]] + sorted(u for u in page_urls if u != col["url"])
    col["total"] = total
    col["first_info"] = first_info
    return col


def build_columns():
    sites = [discover_site(x) for x in load_sites()]
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        cols = [c for site in sites for c in site["cols"]]
        cols = list(ex.map(probe_col, cols))
    return sites, cols


def parse_article(url, col):
    s = fetch(url)
    if len(s) < 400:
        return None
    lines, matched = html_to_lines(s)
    if not lines:
        return None
    title = ""
    mt = re.findall(r"<title>(.*?)</title>", s, re.S | re.I)
    if mt:
        title = clean_text(re.sub(r"<[^>]+>", "", mt[0]))
        title = re.sub(r"\s*[-_|]\s*(?:河北地质大学|%s).*$" % re.escape(col["unit"]), "", title).strip()
    if not title or title in ("404错误提示", "河北地质大学"):
        title = lines[0]
    # 日期
    pub = ""
    md = DATE_RE.search(s[:6000])
    if md:
        pub = f"{md.group(1)}-{int(md.group(2)):02d}-{int(md.group(3)):02d}"
    # 附件：直接文件链接 + 博达 download.jsp 附件（文件名在链接文本里）
    atts = []
    for href, label in re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', s, re.S | re.I):
        href = html.unescape(href.strip())
        label = clean_text(re.sub(r"<[^>]+>", "", label))
        is_file = bool(re.search(r"\.(pdf|docx?|xlsx?|pptx?|zip|rar|wps|et|csv)(\?|$)", href, re.I))
        is_dl = "download.jsp" in href or "DownloadAttachUrl" in href
        if not (is_file or is_dl):
            continue
        fname = label or os.path.basename(urllib.parse.urlparse(href).path)
        if not re.search(r"\.(pdf|docx?|xlsx?|pptx?|zip|rar|wps|et|csv)$", fname, re.I):
            continue
        full = urllib.parse.urljoin(url, href)
        if full not in [a[0] for a in atts]:
            atts.append((full, fname))
    # 正文：去掉文末导航/版权噪声，保留标题/附件说明行
    body = []
    for ln in lines:
        if "上一篇" in ln or "下一篇" in ln or "上一条：" in ln or "下一条：" in ln:
            continue
        if "编审/" in ln or "地址：河北省石家庄市" in ln or "邮编：052161" in ln:
            continue
        body.append(ln)
    text = "\n\n".join(body).strip()
    if len(text) < 4 and not atts:
        return None
    artid = INFO_RE.search(url)
    key = f"{artid.group(1)}-{artid.group(2)}" if artid else hashlib.md5(url.encode()).hexdigest()[:10]
    return {
        "id": "official-" + col["host"].split(".")[0] + "-" + key,
        "title": title[:120],
        "unit": col["unit"],
        "host": col["host"],
        "column": col["name"],
        "published_at": pub,
        "source_url": url,
        "source_note": "原链接",
        "collected_at": TODAY,
        "attachments": atts,
        "text": text,
        "chars": len(text),
    }


def download_attachment(url, artid, host, fname):
    safe = re.sub(r'[^\w.\-\u4e00-\u9fff]', "_", fname or os.path.basename(urllib.parse.urlparse(url).path)) or "file.bin"
    out_dir = os.path.join(ATT, host, artid)
    os.makedirs(out_dir, exist_ok=True)
    dest = os.path.join(out_dir, safe)
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return os.path.relpath(dest, REPO).replace("\\", "/")
    r = subprocess.run(["curl", "-sL", "--max-time", "30", "-A", UA, "-o", dest, url], capture_output=True)
    if r.returncode != 0 or not os.path.exists(dest) or os.path.getsize(dest) < 100 or os.path.getsize(dest) > 10 * 1024 * 1024:
        if os.path.exists(dest):
            os.remove(dest)
        return None
    return os.path.relpath(dest, REPO).replace("\\", "/")


def save_doc(art, att_files):
    yyyy = art["published_at"][:4] if art["published_at"] else "undated"
    rel = f"official/docs/{art['host']}/{yyyy}/{art['id']}.md"
    dest = os.path.join(REPO, rel)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    lines = ["---", f'id: "{art["id"]}"', f'title: "{art["title"].replace(chr(34), chr(39))}"',
             f'unit: "{art["unit"]}"', f'site: "{art["host"]}"', f'column: "{art["column"]}"',
             f'published_at: "{art["published_at"]}"', f'source_url: "{art["source_url"]}"',
             'source_note: "原链接"', f'collected_at: "{art["collected_at"]}"', '---', "",
             "## 原文", "", art["text"], "", "## 出处", "",
             f"- 原链接：<{art['source_url']}>",
             f"- 发布单位：{art['unit']}；栏目：{art['column']}" + (f"；发布日期：{art['published_at']}" if art["published_at"] else ""),
             f"- 采集日期：{art['collected_at']}"]
    if art["attachments"]:
        lines.append("- 附件原链接：")
        for u, fname in art["attachments"]:
            lines.append(f"  - [{fname}]({u})")
    if att_files:
        lines.append("- 本地归档：")
        for a in att_files:
            lines.append(f"  - `{a}`")
    with open(dest, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines) + "\n")
    return rel


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--discover", action="store_true")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--no-attachments", action="store_true")
    args = ap.parse_args()

    sites, cols = build_columns()
    live = [c for c in cols if c["first_info"] > 0 or c["total"] > 0]
    print(f"[discover] sites={len(sites)} ok={sum(1 for s in sites if s['status']=='ok')} columns={len(cols)} live={len(live)} pages={sum(len(c['page_urls']) for c in live)} total_items={sum(c['total'] for c in live)}", flush=True)
    if args.discover:
        with open(os.path.join(BASE, "columns.json"), "w", encoding="utf-8") as f:
            json.dump(cols, f, ensure_ascii=False, indent=2)
        return

    manifest = json.load(open(MANIFEST, encoding="utf-8")) if os.path.exists(MANIFEST) else {}
    seen = set(manifest.keys())
    tasks = []
    for c in live:
        for u in c["page_urls"]:
            tasks.append((u, c))

    # 抓分页里的文章链接
    urls = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        futs = {ex.submit(fetch, u): c for u, c in tasks}
        for fut in concurrent.futures.as_completed(futs):
            c = futs[fut]
            s = fut.result()
            for m in INFO_RE.finditer(s):
                # 博达 CMS 的 info/<col>/<id>.htm 均相对站点根，不随栏目目录变化
                full = "https://" + c["host"] + f"/info/{m.group(1)}/{m.group(2)}.htm"
                if full not in seen and full not in urls:
                    urls[full] = c
    print(f"[collect] new article urls={len(urls)} (already archived={len(seen)})", flush=True)

    if args.limit:
        urls = dict(list(urls.items())[:args.limit])

    done = 0
    att_count = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        futs = {ex.submit(parse_article, u, c): u for u, c in urls.items()}
        for fut in concurrent.futures.as_completed(futs):
            u = futs[fut]
            try:
                art = fut.result()
            except Exception as e:
                print("  ERR", u, e, flush=True)
                continue
            if not art:
                continue
            att_files = []
            if not args.no_attachments:
                for a_url, a_name in art["attachments"][:8]:
                    p = download_attachment(a_url, art["id"].replace("official-", ""), art["host"], a_name)
                    if p:
                        att_files.append(p)
                        att_count += 1
            rel = save_doc(art, att_files)
            with _lock:
                manifest[u] = {k: v for k, v in art.items() if k != "text"}
                manifest[u]["file"] = rel
                done += 1
                if done % 100 == 0:
                    json.dump(manifest, open(MANIFEST, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
                    print(f"  progress {done} docs, {att_count} attachments", flush=True)
    json.dump(manifest, open(MANIFEST, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"[done] new={done} total={len(manifest)} attachments={att_count}", flush=True)


if __name__ == "__main__":
    main()

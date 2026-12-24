---
id: "official-xxzx-1025-1884"
title: "深信服紧急漏洞通告"
unit: "信息中心"
site: "xxzx.hgu.edu.cn"
column: "网络安全"
published_at: ""
source_url: "https://xxzx.hgu.edu.cn/info/1025/1884.htm"
source_note: "原链接"
collected_at: "2026-12-24"
---

## 原文

近日，深信服安全运营团队发现最新漏洞威胁：Linux Kernel IPV4 TCP UAF 漏洞CVE-2026-98432

【漏洞详情】

Linux 内核 IPv4 TCP 协议栈存在一处释放后重用漏洞（CVE-2026-98432，CVSS 9.8）。在 TCP 三次握手过程中，内核将连接请求中携带的 IP 选项对象同时关联到新建的连接套接字和原始请求套接字上，但对象所有权管理存在缺陷：子套接字析构时会直接释放该对象，而请求套接字一侧在并发处理重传 SYN 报文时仍可能读取它。由于相关处理路径存在竞态条件，攻击者无需任何认证，通过高频发送携带 IP 选项的 SYN 报文即可反复尝试触发竞态，造成内核访问已释放内存，导致信息泄露或系统崩溃；在目标启用 MPTCP 等特定场景下，还可远程执行任意代码获得 root 权限。该漏洞自 Linux 4. 4 起引入，影响几乎所有未修复内核，且 POC 已公开。建议尽快升级内核至修复版本，无法及时升级时可临时禁用 MPTCP 作为缓解措施。

目前受影响的 Linux Kernel 版本：

5.10.x <= Linux Kernel < 5.10.272

5.15.x <= Linux Kernel < 5.15.223

6.1.x <= Linux Kernel < 6.1.190

6.6.x <= Linux Kernel < 6.6.159

6.12.x <= Linux Kernel < 6.12.113

6.18.x <= Linux Kernel < 6.18.56

7.2.x <= Linux Kernel < 7.2.10

7.3-rc <= Linux Kernel < 7.3-rc7

官方已发布修复补丁，升级至对应修复版本；

Linux Kernel 5.10.x >= 5.10.272

Linux Kernel 5.15.x >= 5.15.223

Linux Kernel 6.1.x >= 6.1.190

Linux Kernel 6.6.x >= 6.6.159

Linux Kernel 6.12.x >= 6.12.113

Linux Kernel 6.18.x >= 6.18.56

Linux Kernel 7.2.x >= 7.2.10

Linux Kernel 7.3.x,7.3 及后续主线版本已包含修复

下载地址：https://www.kernel.org/

Linux_kernel_IPV4_TCP_UAF漏洞CVE-2026-98432应急响应通告.pdf

## 出处

- 原链接：<https://xxzx.hgu.edu.cn/info/1025/1884.htm>
- 发布单位：信息中心；栏目：网络安全
- 采集日期：2026-12-24
- 附件原链接：
  - [Linux_kernel_IPV4_TCP_UAF漏洞CVE-2026-98432应急响应通告.pdf](https://xxzx.hgu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1946848773&wbfileid=17907049)
- 本地归档：
  - `official/attachments/xxzx.hgu.edu.cn/xxzx-1025-1884/Linux_kernel_IPV4_TCP_UAF漏洞CVE-2026-98432应急响应通告.pdf`

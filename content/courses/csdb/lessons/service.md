### 服务与工具

> 内核只提供 `--serve` 一个常驻入口；人用的活儿由三个小工具分担：终端客户端执行 SQL，查看器拆文件，生成器造 CSV。

```
csdb-gd 造 CSV -> csdbm import 建库 -> csdbm --serve
                                         ├─ csdb-client（REPL / -e）
                                         └─ HTTP JSON
csdb-fm 只读拆 .csdb（页 / 树 / 记录三视角）
```

- 没有图形界面了：以前的网页端已删，只剩终端模式
- 工具都不写库（查看器只读），改数据一律走服务进程

点开「HTTP 服务」「终端客户端」「格式查看器」「数据生成」。

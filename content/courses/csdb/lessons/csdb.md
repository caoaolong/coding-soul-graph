### CSDB 总览

> CSDB 是一台教学数据库：单个 `.csdb` 文件里装着元数据、数据页和一棵内嵌 B+ 树，SQL 从 HTTP 进来，经解析、执行、页管理和 WAL 落到文件上。

```
students.csv -> import -> .csdb（页 + 内嵌 B+ 树）
SQL -> HTTP /sql -> 解析 -> 执行器 -> B+ 树定位 / 数据页扫描
写操作 -> 先写 WAL（fsync）-> 改页（fsync）-> CHECKPOINT
```

- 存储：4KB 页、页头自描述、14 行一页的数据页链、空闲槽/空闲页链
- 索引：B+ 树构建、查找、插入分裂；删除只删条目不合并页
- 恢复：redo-only WAL，启动重放最后一个检查点之后的帧
- 入口：`csdbm <库.csdb> --serve <port>` 只剩 `import` / `index` / HTTP，增删改查统一走 SQL

点开五个分支看细节。已知边界：点查和全表扫描之外没有范围查询；页头 `checksum` 预留为 0；事务是单机单写、无并发隔离。

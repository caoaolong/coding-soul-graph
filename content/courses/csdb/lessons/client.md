### 终端客户端

> `csdb-client` 是类 mysql 的终端：默认 SQL 模式连 `/sql` 在 REPL 里敲语句，`--mode graphql` 改起本地 GraphiQL 网页（开源 IDE）直连 `/graphql`，表格里看结果。

```
csdb> SELECT * FROM students WHERE id = 1;
+----+------------+...
| id | student_no | ...
1 rows in set (0.012 sec)
```

- 模式：默认 `--mode sql` 是 fetch 终端 REPL；`--mode graphql` 起本地 GraphiQL 网页服务并打开浏览器（`--web` 定网页端口、`--no-open` 不弹窗），后端地址由启动参数注入页面
- 一次性：`-e <text>` 执行完即退；`-h` 是主机（不是 help，要加 `--help`）
- 结果：SQL 行按 CSV 拆列画 ASCII 表，表头没有响应时回退内置 11 列；GraphQL 结果由 GraphiQL 页面原生渲染 JSON

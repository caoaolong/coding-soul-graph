### 终端客户端

> `csdb-client` 是类 mysql 的终端：连已启动的后端，REPL 里敲 SQL，表格里看结果。

```
csdb> SELECT * FROM students WHERE id = 1;
+----+------------+...
| id | student_no | ...
1 rows in set (0.012 sec)
```

- 交互：`;` 结束语句（可多行续写）、`exit`/`quit`/`\q` 退出、双击 `Ctrl+C` 退出
- 一次性：`-e <sql>` 执行完即退，可多条分号分隔；`-h` 是主机（不是 help，要加 `--help`）
- 结果：行按 CSV 拆列后画 ASCII 表，表头取后端 `columns`，没有时回退内置 11 列

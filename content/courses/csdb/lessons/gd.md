### 数据生成

> `csdb-gd` 用 faker 生成教学 CSV：预设模板定字段，行数、种子、分隔符都可控，产出喂给 `import`。

#### 用法速览

```
csdb-gd                         # TUI 向导：模版 -> 字段 -> 行数 -> 保存路径 ...
csdb-gd --yes --rows 1000000 --out students.csv
csdb-gd -y --preset student --seed csdb-2026 --out students.csv
```

- 预设：`student`（默认）/ `user` / `employee` / `order` / `custom`，字段可用 `--fields` 覆盖
- 固定 `--seed` 可复现同一份数据，留作业对答案很方便
- 默认 UTF-8 BOM 编码，Excel 打开中文不乱码；生成只产 CSV，不直接建库

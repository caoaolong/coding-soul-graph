### SQL 解析

> 手写小词法 + 递归下降：关键字不分大小写，只认教学子集，超纲语法在解析期拒绝，不猜测。

#### 支持的语法

```
SELECT * FROM students [WHERE id = N]
INSERT INTO students VALUES (11 列)
UPDATE students SET 列 = 值 WHERE id = N
DELETE FROM students WHERE id = N
SHOW DATABASES | SHOW TABLES
```

- `SELECT` 的 `WHERE` 可选，缺省走全表扫描；其余三句必须带 `WHERE id = N`
- 文本值可加单引号或双引号，数字归数字；整数列严格校验，文本列截断零填充
- 末尾分号可选，语句后有多余内容直接报错

解析只产出 `stmt_t`，不碰文件；错误信息带中文段落说明（需要什么、错在哪）。

### 方法

> `IrMethod` 是代码生成的基本单元：一个方法 = 签名 + 局部表 + 语句序列。字节码按方法写出 `Code` 属性，`max_locals` 直接取自局部表的历史峰值。

#### 核心结构

```c
typedef struct {
    char *name;
    int line;
    int col;
    IrType return_type;
    IrParam *params;
    int param_count;
    IrLocals locals;
    IrStmt *stmts;
    int stmt_count;
} IrMethod;
```

#### 解析时发生了什么

1. 读到返回类型与方法名，分配一个 `IrMethod` 槽
2. `parse_params` 填 `params[]`
3. **立刻把形参灌进 `locals` 前 `param_count` 格**（名字、类型各一份拷贝），`locals.base = 0`
4. `parse_block` 解析方法体；块里的语句被摊平进 `stmts[]`（方法体本身不再包一层 `ST_BLOCK`）

```c
m->locals.base = 0;
m->locals.count = m->param_count;
m->locals.max_count = m->param_count;
/* …把 params[i] 复制进 locals.names / types… */
```

#### 要点

- `line` / `col` 记的是**方法名**位置，方便报「方法相关」错误
- 形参既在 `params` 里（对外签名），又在 `locals` 里（对内按槽位访问）——不是冗余，是两种视角
- `max_count` 会在进入更深作用域、声明更多变量时上涨，退栈时 `count` 回落但 `max_count` 保留，正好当 JVM 的 `max_locals`

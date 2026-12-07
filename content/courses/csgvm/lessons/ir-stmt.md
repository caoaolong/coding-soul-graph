### 语句

> `IrStmt` 是控制流与副作用的节点。所有语句共用一个结构体，靠 `kind` 区分字段含义——解析时 `memset` 清零，再按语法填需要的部分。

#### 种类

```c
typedef enum {
    ST_RETURN,
    ST_PRINT,         /* System.out.println(...) */
    ST_DECL,          /* 带初始化的局部声明 */
    ST_ASSIGN,
    ST_IF,
    ST_WHILE,
    ST_BLOCK,         /* 目前 mainly 给 for 降级用 */
    ST_EXPR,          /* 单独的调用表达式当语句 */
    ST_ARRAY_STORE    /* a[i] = v */
} IrStmtKind;
```

#### 核心结构

```c
struct IrStmt {
    IrStmtKind kind;
    int slot;           /* DECL / ASSIGN / ARRAY_STORE 的目标槽；无则 -1 */
    IrType type;        /* 声明或赋值目标类型 */
    int line, col;
    IrExpr *expr;       /* 条件、右值、返回值、打印参数… */
    IrExpr *array;      /* ST_ARRAY_STORE */
    IrExpr *index;      /* ST_ARRAY_STORE */
    IrBlock then_block; /* if/while/block 的主体；while 只用 then */
    IrBlock else_block; /* if 的 else；可为空 */
};
```

#### 几种代表性映射

| 源码形态 | kind | 关键字段 |
|---|---|---|
| `return e;` | `ST_RETURN` | `expr` |
| `System.out.println(e);` | `ST_PRINT` | `expr` |
| `int x = e;` | `ST_DECL` | `slot` + `type` + `expr` |
| `x = e;` | `ST_ASSIGN` | `slot` + `type` + `expr` |
| `if (c) … else …` | `ST_IF` | `expr` + `then_block` + `else_block` |
| `while (c) …` | `ST_WHILE` | `expr` + `then_block` |
| `foo(a,b);` | `ST_EXPR` | `expr`（通常是 `EX_CALL`） |
| `a[i] = v;` | `ST_ARRAY_STORE` | `array` + `index` + `expr` |

`else if` 不会长成特殊节点：外层 `ST_IF` 的 `else_block` 里只放**一条**嵌套的 `ST_IF`。

#### 设计取舍

字段「够用即可」——没有独立的 `IrIf` / `IrWhile` 类型，少一套分配与释放路径；代价是读代码时要先看 `kind` 再解释字段。codegen 同样是一个大的 `switch (s->kind)`。

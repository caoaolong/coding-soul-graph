### 比较运算

> 比较是表达式 `EX_CMP`，结果在语义上是布尔值。六个关系符收成 `IrCmpOp`，由 `parse_cmp` 一层吃完；多字符运算符依赖词法阶段拆开的两个 `TK_SYMBOL`，用 `accept2` 拼回。

#### 核心定义

```c
typedef enum {
    CMP_LT,   /* <  */
    CMP_LE,   /* <= */
    CMP_GT,   /* >  */
    CMP_GE,   /* >= */
    CMP_EQ,   /* == */
    CMP_NE    /* != */
} IrCmpOp;

struct { IrCmpOp op; IrExpr *lhs, *rhs; } cmp;
```

#### 解析片段

```c
if (accept2(ps, "<", "=")) op = CMP_LE;
else if (accept2(ps, ">", "=")) op = CMP_GE;
else if (accept2(ps, "=", "=")) op = CMP_EQ;
else if (accept2(ps, "!", "=")) op = CMP_NE;
else if (accept(ps, "<")) op = CMP_LT;
else if (accept(ps, ">")) op = CMP_GT;
```

`make_cmp` 与 `make_bin` 同形：新建 `EX_CMP`，填 `op` / `lhs` / `rhs`。

#### 在控制流里的用法

`if` / `while` 的条件就是普通 `IrExpr *`。codegen 不会要求条件必须是 `EX_CMP`：任意表达式都能当成布尔用（`emit_branch` / `emit_bool_value`），但源码里最常见的仍是比较节点。把比较做成表达式而不是语句，才有 `boolean b = a < 3;` 这种写法的空间。

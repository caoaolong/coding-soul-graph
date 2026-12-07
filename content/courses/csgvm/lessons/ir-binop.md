### 算术运算

> 二元算术不单独占一种语句，而是表达式节点 `EX_BIN`，操作符收成 `IrBinOp`。取负是一元的 `EX_NEG`，不在这个枚举里。

#### 核心定义

```c
typedef enum {
    OP_ADD,
    OP_SUB,
    OP_MUL,
    OP_DIV,
    OP_REM          /* % */
} IrBinOp;

/* 挂在 IrExpr.u.bin 上 */
struct { IrBinOp op; IrExpr *lhs, *rhs; } bin;
```

#### 怎么长到树上

解析器按优先级分层：

- `parse_mul`：吃 `*` `/` `%` → `OP_MUL` / `OP_DIV` / `OP_REM`
- `parse_add`：吃 `+` `-` → `OP_ADD` / `OP_SUB`

每读到一个运算符就包一层：

```c
static IrExpr *make_bin(IrBinOp op, IrExpr *lhs, IrExpr *rhs) {
    IrExpr *e = new_node(EX_BIN);
    e->u.bin.op = op;
    e->u.bin.lhs = lhs;
    e->u.bin.rhs = rhs;
    return e;
}
```

于是 `a + b * c` 自然变成 `ADD(a, MUL(b, c))`，与源码书写顺序无关、与运算顺序一致。

#### 和代码生成

codegen 对 `EX_BIN` 先递归求值左右操作数（栈式），再按 `op` 发射 `iadd` / `isub` / `imul` / `idiv` / `irem`。字符串拼接若要支持，会在类型检查分支里走另一条路径——枚举本身只表达「五种算术」。

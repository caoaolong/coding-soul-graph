### 表达式

> `IrExpr` 是 IR 里唯一「全堆分配、带 tagged union」的节点。算术、比较、调用、数组读写都落在这里；语句通过指针挂上一棵（或几棵）表达式子树。

#### 种类一览

```c
typedef enum {
    EX_INT, EX_STRING, EX_BOOL,   /* 字面量 */
    EX_LOCAL,                     /* 局部 / 参数，已是 slot */
    EX_BIN, EX_NEG,               /* 算术与取负 */
    EX_CMP, EX_NOT, EX_LOGIC,     /* 比较与逻辑 */
    EX_CALL,                      /* 方法调用 */
    EX_NEW_ARRAY,                 /* new T[size] */
    EX_ARRAY_LOAD,                /* a[i] */
    EX_ARRAY_LENGTH               /* a.length */
} IrExprKind;
```

#### 核心结构

```c
struct IrExpr {
    IrExprKind kind;
    IrType local_type;   /* 仅 EX_LOCAL：解析时写好的静态类型 */
    union {
        int32_t int_value;                                    /* INT / BOOL */
        char *string;                                         /* STRING，IR 拥有 */
        int slot;                                             /* LOCAL */
        struct { IrBinOp op; IrExpr *lhs, *rhs; } bin;
        struct { IrCmpOp op; IrExpr *lhs, *rhs; } cmp;
        struct { IrLogicOp op; IrExpr *lhs, *rhs; } logic;
        IrExpr *operand;                                      /* NEG / NOT / LENGTH */
        struct { char *name; IrExpr **args; int arg_count; } call;
        struct { IrType elem_type; IrExpr *size; } new_array;
        struct { IrExpr *array; IrExpr *index; } at;           /* ARRAY_LOAD */
    } u;
};
```

#### 分配与释放

```c
IrExpr *ir_alloc_expr(void);   /* 进全局表，calloc 清零 */
void ir_free(IrProgram *);     /* 先按表释放所有表达式，再拆方法 */
```

- 子表达式指针**不**构成所有权树：父子都登记在同一张全局表里，释放时按表扫，只对 `EX_STRING` / `EX_CALL` 额外 `free` 字符串和 `args` 数组
- 解析器用 Pratt / 分层函数（`parse_primary` → `postfix` → `unary` → `mul` → `add` → `cmp` → `logic_and` → `logic_or`）保证优先级，每层返回的都是 `IrExpr *`

#### 读表达式时怎么下手

1. 先看 `kind`
2. 再进对应的 `u.xxx`
3. `EX_LOCAL` 额外看 `local_type`，决定后面用 `i*` 还是 `a*` 指令族

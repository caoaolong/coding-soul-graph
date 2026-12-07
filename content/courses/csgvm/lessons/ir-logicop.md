### 逻辑运算

> 逻辑与/或是表达式 `EX_LOGIC`，操作符只有两个：`LOGI_AND`、`LOGI_OR`。短路语义不在 IR 结构里写死，而由代码生成按 `op` 发射跳转时体现。

#### 核心定义

```c
typedef enum {
    LOGI_AND,   /* && */
    LOGI_OR     /* || */
} IrLogicOp;

struct { IrLogicOp op; IrExpr *lhs, *rhs; } logic;
```

一元 `!` 是另一种 kind：`EX_NOT`，操作数在 `u.operand`，**不**走 `IrLogicOp`。

#### 优先级

解析分层保证：

```
比较  <  &&  <  ||
```

- `parse_logic_and`：在比较之上吃 `&&`
- `parse_logic_or`：再在其上吃 `||`

所以 `a < b && c || d` 会先绑成 `( (a < b) && c ) || d`。

#### 和比较的分工

| | 比较 `EX_CMP` | 逻辑 `EX_LOGIC` |
|---|---|---|
| 操作数语义 | 通常是数值/引用 | 布尔（或可当布尔用的表达式） |
| 运算符个数 | 6 | 2 |
| 典型后端 | `if_icmp*` | 短路跳转 |

IR 把它们拆开，codegen 才能对症下药：比较适合「算完留下 0/1 或直接分支」，逻辑适合「左值已定就跳过右值」。

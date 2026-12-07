### 参数

> `IrParam` 极薄：只有名字和类型。它描述的是方法**签名**上的形参；真正读写时，变量已经以槽位的形式活在 `IrLocals` 里。

#### 核心结构

```c
typedef struct {
    char *name;
    IrType type;
} IrParam;
```

#### 解析逻辑

`parse_params` 在 `(` `)` 之间循环：类型 → 标识符 → 可选逗号。拒绝 `void` 参数。

```c
m->params[m->param_count].name = dup_text(...);
m->params[m->param_count].type = type;
m->param_count++;
```

随后这些参数被**按顺序**写入局部表下标 `0 … param_count-1`，与 JVM 调用约定一致：调用者压栈的实参，进入方法后就落在最低的几个 local 槽。

#### 为什么单独挂一张表

- 签名打印、JSON dump、将来做重载/校验时，只看 `params` 即可，不必从 locals 里「猜哪些是参数」
- 参数名字符串由 IR 拥有；`ir_free` 时按 `param_count` 释放，再释放 `params` 数组本身

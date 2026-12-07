### 局部变量表

> `IrLocals` 是方法内所有「有名字的值」的登记簿：参数占前几格，其后是声明出来的局部变量。表达式里的标识符在解析期就被换成槽位，后面再也不查字符串。

#### 核心结构

```c
typedef struct {
    char **names;
    IrType *types;
    int count;        /* 当前作用域链可见的变量数 */
    int max_count;    /* 历史峰值，用于 max_locals */
    int cap;
    int base;         /* 槽位 = base + 表内下标；本课恒为 0 */
} IrLocals;
```

#### 作用域怎么做

解析器另有一个 `marks[]` 栈（不在 `IrLocals` 里）：进入 `{` / `for` 时把当前 `count` 压栈，离开时弹栈并**把 `count` 截回去**。

```c
/* 反向扫描：内层同名优先，实现遮蔽 */
static int locals_find(IrLocals *l, const char *name) {
    for (int i = l->count - 1; i >= 0; i--) {
        if (strcmp(l->names[i], name) == 0) return l->base + i;
    }
    return -1;
}
```

- 同一作用域重复声明 → 报错
- 内层可以遮蔽外层同名变量（找的时候从后往前扫）
- 退出作用域后名字不可见，但槽位编号曾经用过，所以 `max_count` 不回退

#### 和字节码的关系

`EX_LOCAL` / `ST_ASSIGN` / `ST_DECL` 一律带 `slot`。codegen 把它映射成 `iload` / `istore` / `aload` / `astore` 等指令的局部变量下标——IR 阶段把「名字 → 下标」这一步做完，生成器就只用数字。

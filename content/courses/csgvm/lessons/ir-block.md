### 语句块

> `IrBlock` 就是「一段有序语句」：`items` + `count`。花括号 `{…}`、`if`/`while` 的分支、以及 `for` 降级后的外层包裹，都是它。

#### 核心结构

```c
typedef struct {
    IrStmt *items;
    int count;
} IrBlock;
```

嵌在 `IrStmt` 里的两个块：

```c
IrBlock then_block;
IrBlock else_block;
```

#### 解析时的职责

`parse_block` 做三件事：

1. 期望 `{`，并 `scope_push` —— 块内声明的变量出了 `}` 就不可见
2. 循环 `parse_stmt`，追加到 `items`
3. 期望 `}`，`scope_pop` 截断 `locals.count`

空的 `else` 就是 `items == NULL && count == 0`，不必特殊标记。

#### `for` 如何变成块

源码里的 `for (init; cond; upd) body` **不会**保留成独立 kind，而是：

```
ST_BLOCK {
  init;
  ST_WHILE(cond) {
    body;
    upd;
  }
}
```

外层 `ST_BLOCK` 还带着 `for` 自己的作用域，使循环变量在循环结束后消失。这是 IR「贴近后端」的典型例子：少一种语句，codegen 只会写 `while`。

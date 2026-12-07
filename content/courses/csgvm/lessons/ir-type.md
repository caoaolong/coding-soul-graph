### 类型

> `IrType` 是编译器认得的全部静态类型。参数、局部、声明、表达式上的注解，最终都收成这几个枚举值——没有泛型、没有用户自定义类类型（本课只编译一个 class 里的静态方法逻辑）。

#### 核心定义

```c
typedef enum {
    TY_VOID,
    TY_INT,
    TY_STRING,
    TY_STRING_ARRAY,
    TY_INT_ARRAY,
    TY_BOOL
} IrType;

static inline IrType ir_element_type(IrType type) {
    if (type == TY_INT_ARRAY) return TY_INT;
    if (type == TY_STRING_ARRAY) return TY_STRING;
    return TY_VOID;
}

static inline int ir_is_array(IrType type) {
    return type == TY_INT_ARRAY || type == TY_STRING_ARRAY;
}
```

#### 源码怎么映过来

| 源码写法 | IrType |
|---|---|
| `void` | `TY_VOID`（只作返回类型） |
| `int` | `TY_INT` |
| `boolean` | `TY_BOOL` |
| `String` | `TY_STRING` |
| `int[]` | `TY_INT_ARRAY` |
| `String[]` | `TY_STRING_ARRAY` |

解析类型时看到 `int` / `String` 后会再试吃一对 `[]`。

#### 类型在树上的挂点

- `IrParam.type` / `IrLocals.types[i]`：名字的静态类型
- `IrMethod.return_type`：返回类型
- `IrStmt.type`：声明或赋值目标类型；数组存储时是**元素**类型
- `IrExpr.local_type`：仅 `EX_LOCAL`，避免 codegen 再查表
- `EX_NEW_ARRAY` 的 `elem_type`：元素类型（不是数组类型本身）

`ir_is_array` / `ir_element_type` 把「是不是数组、元素是什么」收成两个小函数，数组下标赋值与 `length` 都走它们，避免到处手写 `== TY_INT_ARRAY || …`。

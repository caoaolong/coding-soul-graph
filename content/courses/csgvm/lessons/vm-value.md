### 运行时值

> 操作数栈和局部变量表里的每一格都是 `Value`：一个字节的种类，加一个 32 位载荷。引用不指向堆对象本体，载荷是堆数组下标（句柄）。

#### 核心结构

```c
typedef enum {
    VAL_INT = 0,
    VAL_REF = 1,
    VAL_NULL = 2
} ValueKind;

typedef struct {
    uint8_t kind;
    int32_t data;
} Value;
```

三个构造函数把种类写死：`v_int(x)`、`v_ref(handle)`、`v_null()`（data 恒为 0）。

#### 取值时的约定

- `value_as_int` 要求 `VAL_INT`。引用或 `null` 当整数用，报 *expected int value* 并失败。`iadd`、分支、数组下标都走这里
- `value_as_string`：`VAL_NULL` 印成文本 `"null"`；`VAL_REF` 必须指到 `OBJ_STRING`，返回其 `text`。这是 `println(String)` 的路径
- 数组元素里的空引用不用 `VAL_NULL` 存在格子里，而是句柄 `-1`（见「数组」）。取出来时才变回 `v_null()`

局部变量没有「未初始化」种类。新帧 `memset` 成 0，kind 落在 `VAL_INT`。入口引用参数会显式写成 `v_null()`，避免把槽 0 的 0 当成合法句柄。

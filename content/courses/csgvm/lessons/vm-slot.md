### 槽位

> `ClValue` 是字段的运行时格子，和操作数栈上的 `Value` 同形：一个 kind 加一个 `int32`。静态字段放在 `LoadedClass.statics`，实例字段放在堆对象的 `slots`。

#### 核心结构

```c
typedef struct {
    uint8_t kind;    /* 0=int, 1=ref, 2=null ，与 VAL_* 一致 */
    int32_t data;    /* int 本值，或堆句柄 */
} ClValue;
```

#### 怎么填初值

`prepare_statics` 与 `init_instance_slots` 用同一套规则：

- 先按槽位数 `calloc`，kind 暂记 `VAL_INT`、data 为 0
- 再看字段描述符：`L…;` 或 `[` 开头改成 `VAL_NULL`
- 没有 static 字段时 `statics` 保持 `NULL`；没有实例字段时 `slots` 保持 `NULL`，`slot_count = 0`

#### 读写

`getstatic` / `getfield` 按 kind 压回栈：`VAL_INT` → `v_int`，`VAL_REF` → `v_ref`，其余 → `v_null`。

`putstatic` / `putfield` 把栈顶 `Value` 的 kind 和 data 原样写进槽，不再按描述符检查类型。类型对不对，靠的是编译器已经生成了匹配的字节码。

`System.out` 不进槽：`getstatic` 认出 `java/lang/System.out` 后直接压一个 `null` 占位，后面的 `println` 丢掉这个接收者。

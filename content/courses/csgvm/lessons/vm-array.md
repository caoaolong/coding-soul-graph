### 数组

> 数组只有两种：`int[]` 与 `String[]`。长度在分配时定死，元素区单独 `malloc`。引用仍然是堆句柄，空元素用 `-1` 而不是单独的对象。

#### 创建

| 指令 | 结果 | 限制 |
|---|---|---|
| `newarray` | `OBJ_INT_ARRAY` | `atype` 必须是 10（`T_INT`）；`calloc` 零填充 |
| `anewarray` | `OBJ_STRING_ARRAY` | 常量池 Class 必须是 `java/lang/String`；每格初始化为 `-1` |

长度从操作数栈弹出。负数报 *negative array size*。长度为 0 仍分配 1 个元素的缓冲，避免 `malloc(0)`，但 `length` 记 0，访问会越界失败。

#### 读写

`iaload` / `iastore` 要求 `OBJ_INT_ARRAY`；`aaload` / `aastore` 要求 `OBJ_STRING_ARRAY`。种类不对报 *array type mismatch*。`null` 数组引用在 `array_of` 里单独报错。

下标必须满足 `0 <= index < length`，否则 *array index out of bounds*。

`aastore` 只接受 `null` 或 `OBJ_STRING` 句柄。存进去的是句柄本身；`aaload` 见到 `-1` 再压回 `v_null()`。

`arraylength` 替换栈顶引用为 `length`，两种数组都可以，非数组报错。

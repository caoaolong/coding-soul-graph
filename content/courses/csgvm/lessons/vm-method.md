### 方法信息

> `MethodInfo` 是类文件里一个方法被解释器看到的样子：访问标志、名字、描述符，加上从 `Code` 属性拷出来的字节码。没有 `Code` 的方法（抽象、本地）不能被调用。

#### 核心结构

```c
typedef struct {
    uint16_t access_flags;
    uint16_t name_index;
    uint16_t desc_index;
    uint16_t max_stack;
    uint16_t max_locals;
    uint8_t *code;       /* Code 属性中的字节码副本 */
    uint32_t code_len;
} MethodInfo;
```

`parse_methods` 遍历方法属性，只认名字为 `"Code"` 的那一个：前 8 字节是 `max_stack`、`max_locals`、`code_length`，随后 `memcpy` 出字节码。其它属性（行号、局部变量表、栈映射帧）按长度跳过。

#### 查找

| 函数 | 匹配 |
|---|---|
| `cf_find_method(cf, name, desc)` | 名字 **和** 描述符，给 `invokestatic` / `invokespecial` |
| `cf_find_method_named(cf, name)` | 只比名字，给入口 `main` 和 `<clinit>` |

解释器建帧时把 `code` / `code_len` 抄进 `Frame`，`pc` 从 0 开始。`max_stack` 与 `max_locals` 存在结构体里，但循环用的是固定上限 `STACK_CAP` / `LOCALS_CAP`（都是 256），并不按方法元数据动态分配。

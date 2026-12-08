### 常量池

> `CpEntry` 是常量池的一格。tag 决定 union 里哪一段有效。下标 0 保留，与 JVM 规范一致；解释器拿到 0 或越界下标一律失败。

#### 核心结构

```c
typedef struct {
    uint8_t tag;
    union {
        struct { uint16_t name_index; } class_ref;          /* Class / String / … */
        struct { uint8_t *bytes; uint16_t len; } utf8;      /* 自有缓冲，末尾补 0 */
        struct { uint16_t class_index, name_and_type_index; } ref;
        struct { uint16_t name_index, desc_index; } nat;
        struct { uint16_t hi, lo; } integer;                /* 高 16 位在前 */
    } u;
} CpEntry;
```

`cf_utf8` 只接受 tag `1`。其它项里的名字都是再间接一次 Utf8。

#### 解释器真正会用的 tag

| tag | 含义 | 谁在用 |
|---|---|---|
| `1` | Utf8 | 所有名字、描述符 |
| `3` | Integer | `ldc`：`(hi << 16) \| lo` 压成 `int` |
| `7` | Class | `new`、`anewarray` 取类名 |
| `8` | String | `ldc` 去堆上 intern |
| `9` / `10` / `11` | Fieldref / Methodref / InterfaceMethodref | 字段访问与调用 |
| `12` | NameAndType | 从 ref 拆出名字和描述符 |

`Float`、`Long`、`Double`、`MethodHandle`、`Dynamic` 读文件时只把指针挪过，不写入 union。`ldc` 遇到不是 `3` 也不是 `8` 的项，报 *unsupported ldc constant*。

引用项用 `ref_full`：tag 必须是 9/10/11，再跳到 NameAndType（tag 12），取出 Utf8 名字；需要描述符时一并返回。字段访问只要名字，调用还要描述符来数参数。

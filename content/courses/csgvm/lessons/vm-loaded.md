### 已加载类

> `LoadedClass` 是加载器缓存里的一条记录：原始字节、解析后的 `ClassFile`、初始化状态、静态字段槽。缓存键不是文件名，而是常量池里 `this_class` 的二进制名。

#### 核心结构

```c
typedef struct {
    char *name;        /* 二进制名，如 Util */
    ClassFile cf;
    uint8_t *bytes;    /* 原始文件缓冲，随 LoadedClass 释放 */
    int init_state;    /* CL_INIT_NONE / BUSY / DONE */
    ClValue *statics;  /* 仅 static 字段；未 prepare 时为 NULL */
} LoadedClass;
```

#### define_class

`cl_load` / `cl_load_file` 读到字节后都进 `define_class`：

1. `cf_read` 解析；魔数不对或截断则报 *invalid class file* 并丢掉缓冲
2. `cf_class_name` 取真实类名。已有同名缓存则释放本次解析，返回旧记录（同一类从两条路径进来不会存两份）
3. 拷贝类名，`class_count++`。此时 `init_state` 仍是 `CL_INIT_NONE`，`statics` 仍是 `NULL`

初始化是另一步：第一次 `getstatic` / `putstatic` / `new` / `invoke*` 碰到这个类时，`ensure_initialized` 才分配静态槽并执行 `<clinit>`。

### 类加载器

> `ClassLoader` 只做一件事：按 classpath 把 `.class` 读进内存，并用类的二进制名缓存。它不验证字节码，也不执行 `<clinit>`。

#### 核心结构

```c
struct ClassLoader {
    char **roots;          /* classpath 拆开的目录 */
    int root_count;
    LoadedClass *classes;  /* 已定义类，按 this_class 名查找 */
    int class_count;
    int class_cap;
};
```

`cl_create` 用 `';'`（非 Windows 还认 `':'`）切开 classpath。空串或 `NULL` 当成 `"."`。末尾的 `/` `\` 会裁掉。

#### 两条加载入口

| 调用 | 何时用 |
|---|---|
| `cl_load_file(cl, path)` | 命令行直接给了 `Main.class` 或带分隔符的路径 |
| `cl_load(cl, binary_name)` | 字节码里的类名，如 `Util`、`pkg/Foo` |

`cl_load` 先查缓存。未命中则在每个 root 下把 `/` 换成平台分隔符，拼上 `.class`，静默打开，交给 `define_class`。

#### 引导类不落盘

名字以 `java/` 开头的类 `cl_is_bootstrap_name` 直接拒绝，向 stderr 报 *bootstrap class is not loaded from disk*。`java/lang/Object`、`java/lang/System`、`java/lang/String` 不会变成 `LoadedClass`；解释器在 `getstatic` / `invokevirtual` / `invokespecial` 里分别特判。

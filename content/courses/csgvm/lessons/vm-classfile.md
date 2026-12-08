### 类文件

> `ClassFile` 是 `cf_read` 从 `CAFEBABE` 字节流里留下的运行时视图。解释器之后只碰常量池、字段表和方法的 `Code`，其余属性整段跳过。

#### 核心结构

```c
typedef struct {
    uint16_t minor, major;
    uint16_t cp_count;
    CpEntry *cp;             /* 下标从 1 开始，cp[0] 空着 */
    uint16_t access_flags;
    uint16_t this_class;     /* 常量池 Class 项 */
    uint16_t super_class;
    uint16_t fields_count;
    FieldInfo *fields;
    uint16_t methods_count;
    MethodInfo *methods;
} ClassFile;
```

#### cf_read 留下什么

- 校验魔数 `0xCAFEBABE`，记下版本号
- 按 tag 填常量池（见「常量池」）。`Long` / `Double` 占两个槽，读的时候 `i++`
- `this_class` / `super_class` 只存下标
- **接口表直接跳过**，不建数组
- 字段只留访问标志、名字、描述符；字段上的属性（含 `ConstantValue`）整段跳过
- 方法除名字和描述符外，只摘 `Code` 属性里的 `max_stack`、`max_locals` 和字节码；`StackMapTable`、异常表都不保留

`cf_class_name` 顺着 `this_class` → `Class` → `Utf8` 取出二进制名，加载器拿它做缓存键。`cf_ref_class_name` 则从 `Fieldref` / `Methodref` 取出拥有者类名，供 `getstatic` 和 `invoke*` 决定去加载哪一个类。

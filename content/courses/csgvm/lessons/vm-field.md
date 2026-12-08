### 字段信息

> `FieldInfo` 只保留「是不是 static、叫什么、描述符是什么」。运行时的值不在这里，而在 `LoadedClass.statics` 或实例的 `slots` 里。本结构是声明顺序，槽位下标按这个顺序另算。

#### 核心结构

```c
typedef struct {
    uint16_t access_flags;   /* 用到的只有 ACC_PUBLIC / ACC_STATIC */
    uint16_t name_index;
    uint16_t desc_index;
} FieldInfo;
```

字段属性在 `cf_read` 里整段跳过，所以没有 `ConstantValue`。静态字段的初值完全靠 `<clinit>` 写槽；没写过的就是 0 或 `null`。

#### 从名字到槽

`find_field_index` 按 Utf8 名字线性查找，返回它在 `fields[]` 里的下标。

槽位不是这个下标。static 与实例各自从 0 编号，中间夹着的另一类字段要跳过：

```c
/* static_slot_index：数 field_index 之前有多少个 ACC_STATIC */
/* instance_slot_index：数 field_index 之前有多少个非 static */
```

因此「类里第 3 个字段」可能是「第 1 个实例槽」。`getstatic` 走 static 槽，`getfield` 走实例槽；标志不对就报 *unknown static field* 或 *unknown instance field*。

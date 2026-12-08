### 实例

> `new` 分配一个尚未执行构造方法的实例：句柄压栈，字段槽按声明顺序零初始化。真正的构造是后面的 `invokespecial <init>`，本对象自己不跑代码。

#### 对象上用到的字段

```c
LoadedClass *inst_class;  /* 哪个已加载类 */
ClValue *slots;            /* 非 static 字段，与 statics 同一槽类型 */
int slot_count;
```

`new` 的操作数是常量池 Class 下标：

1. 取出二进制名，`cl_load`（`java/*` 会失败，因此不能 `new` 引导类）
2. `ensure_initialized`，所以实例创建前类的 `<clinit>` 已经跑完
3. `heap_alloc(OBJ_INSTANCE)`，`init_instance_slots` 按非 static 字段数建槽：数值 0，引用 `null`
4. 压 `v_ref(handle)`

编译器通常接着 `dup`，把同一句柄留给 `putfield` / 后续使用，另一份交给 `<init>`。

#### 字段访问

`getfield` / `putfield` 先 `instance_of`：`null`、非引用、或不是 `OBJ_INSTANCE` 都失败。再用对象自己的 `inst_class` 找字段（不看当前帧的类），拒绝 static 字段，然后按下标读写 `slots`。没有按继承链向上找字段——每个类只认自己 `fields[]` 里的实例槽。

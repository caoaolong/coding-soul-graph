### 方法调用

> 三条调用指令都从常量池拿 Methodref（名字、描述符、拥有者类），但只有 static 与 special 会真的建帧。`invokevirtual` 在这台机器上只服务 `println`。

参数个数由描述符计算：从 `(` 扫到 `)`，`[` 不单独计数，`L…;` 算一个槽。没有 `long` / `double` 的双槽。

#### invokestatic

1. `cl_load(owner)`，然后 `ensure_initialized`
2. `cf_find_method(name, desc)`，必须有 `Code`
3. 调用者栈上弹出 `argc` 个值，**自右向左**写入新帧 `locals[0..)`
4. 新帧入栈，循环下一轮自然去跑被调方法

返回值不在这里处理：被调方法的 `ireturn` 会把值压回当时的调用者。

#### invokespecial

- `java/lang/Object.<init>`：只丢掉栈顶接收者，不建帧
- 其它（本类 `<init>`）：同样先初始化拥有者类，接收者进 `locals[0]`，参数从 `locals[1]` 起。没有按 `super` 做方法解析，名字和描述符必须在那个类自己的方法表里

#### invokevirtual

只接受名字 `println`。弹出参数和接收者（接收者丢弃，因为 `System.out` 只是个 `null` 占位）：

| 描述符里看到 | 打印 |
|---|---|
| `Ljava/lang/String;` | 字符串文本，`null` 引用印 `null` |
| `(Z)` | `true` / `false` |
| 其它 | 按 int 的十进制 |

没有虚表，也没有 `invokeinterface`。用户写的实例方法若被编译成 `invokevirtual`，会报 *unsupported virtual method*。

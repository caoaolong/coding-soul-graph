### 解释循环

> `exec_loop` 是取指循环：帧深回到 `min_frames` 就返回，否则读当前帧 `code[pc]`，`pc++`，按 opcode 改栈、局部表或 `pc`。`execute` 就是 `exec_loop(vm, 0)`，从入口帧一直跑到进程结束。

每条指令之前若 `trace` 非 0，打印 `[pc] op sp 栈顶种类 帧号`。`pc` 越过 `code_len` 报 *method fell off the end*——正常方法应以 `return` / `ireturn` 结束，而不是落到字节码外面。

#### 已实现的指令

| 范围 | 作用 |
|---|---|
| `nop`、`iconst_*`、`bipush`、`sipush`、`ldc` | 常量入栈。`ldc` 只认 Integer 与 String |
| `iload` / `aload` 及 `_0.._3` | 局部表 → 栈。实现上不区分 int 与引用 |
| `istore` / `astore` 及 `_0.._3` | 栈 → 局部表 |
| `iadd` `isub` `imul` `idiv` `irem` `ineg` | 栈上 int 运算。除以 0 报算术异常；`INT_MIN / -1` 按 JVM 保住最小值 |
| `ifeq` `ifne` `if_icmp*` `goto` | 偏移相对**本条指令起始**地址，不是相对 `pc` 已后移的位置 |
| `pop` `dup` | 丢掉栈顶，或复制栈顶一字（给 `new` 后留一份引用） |
| `getstatic` `putstatic` `getfield` `putfield` | 见「槽位」「字段信息」 |
| `invokevirtual` `invokespecial` `invokestatic` | 见「方法调用」 |
| `new` `newarray` `anewarray` `arraylength` `*aload` `*astore` | 见「实例」「数组」 |
| `return` `ireturn` | 弹帧。入口帧上的 `ireturn` 额外打印 `Result:` |

未列出的 opcode 打印 *unsupported opcode* 并失败。分支目标越出 `code_len`、栈下溢、局部表下标 ≥ 256，同样直接失败，不做字节码验证器那一步。

`<clinit>` 复用同一个循环，但 `min_frames` 设成压入 `<clinit>` 之前的深度，所以类初始化返回时不会把用户方法一起弹掉。

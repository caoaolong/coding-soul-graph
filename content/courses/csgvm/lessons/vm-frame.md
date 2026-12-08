### 栈帧

> 一次方法激活就是一帧。`Vm.frames` 是长度 64 的数组，`frame_count` 是有效深度；解释循环永远只动最上面那一帧，调用时 `frame_count++`，`return` 时减回去。

#### 核心结构

```c
typedef struct {
    Value locals[256];       /* 局部变量表，含参数；槽 0 起 */
    Value stack[256];        /* 操作数栈 */
    int sp;                  /* 栈顶下标，空栈为 0 */
    const MethodInfo *method;
    ClassFile *clazz;        /* 解析常量池用的「当前类」 */
    const uint8_t *code;
    uint32_t code_len;
    uint32_t pc;
} Frame;
```

`locals` 与 `stack` 都是 `Value`。局部表按下标访问（`iload_0` 就是 `locals[0]`）；操作数栈只在顶端增删。

#### 帧从哪来

| 来源 | locals 怎么填 |
|---|---|
| 入口 `main` | `init_root_params`：引用形参放 `null`，其它放 `0`。没有调用者传实参 |
| `<clinit>` | 全 0。描述符无参数 |
| `invokestatic` | 从调用者栈上自右向左弹出，放进 `locals[0..argc)` |
| `invokespecial` | 接收者放 `locals[0]`，参数从 `locals[1]` 起 |

新帧 `pc = 0`、`sp = 0`，`code` 指向被调方法的字节码副本。深度达到 64 报 *call stack overflow*。

`return` 若只剩入口帧，直接结束 `vm_run_class`。`ireturn` 在还有调用者时，把弹出的值压回上一帧的操作数栈。

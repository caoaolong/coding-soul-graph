### 类初始化

> 类的静态状态用三态机守着：没准备、正在跑 `<clinit>`、已经完成。`ensure_initialized` 在第一次使用该类时调用，和 JVM 一样允许 `<clinit>` 再入。

#### 状态

```c
enum {
    CL_INIT_NONE = 0,
    CL_INIT_BUSY = 1,   /* <clinit> 还在栈上 */
    CL_INIT_DONE = 2
};
```

`ensure_initialized`：

1. 已是 `DONE` 或 `BUSY`：直接返回。`BUSY` 表示当前线程（这里就是这条解释栈）正在初始化它，再用到该类时读默认值，避免死递归
2. `prepare_statics`：按 static 字段个数 `calloc` 出 `ClValue[]`。`int` 置 0，描述符以 `L` 或 `[` 开头的置 `VAL_NULL`
3. 状态改为 `BUSY`
4. 若有带 `Code` 的 `<clinit>`，压一帧，`exec_loop(vm, base)` 只跑到这一帧退干净（`min_frames` 是压帧前的深度）
5. 成功后标 `DONE`

谁会触发：`getstatic`、`putstatic`、`invokestatic`、`invokespecial`（用户类）、`new`。入口 `main` 在建根帧之前也会对主类调用一次，所以主类的静态初始化早于 `main`。

失败（堆耗尽、`<clinit>` 字节码出错、调用栈超过 64）返回 -1，状态留在 `BUSY`，调用方终止进程。没有 JVM 那种 `ExceptionInInitializerError` 包装。

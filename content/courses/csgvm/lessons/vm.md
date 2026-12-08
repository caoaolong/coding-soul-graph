### 虚拟机

> `csgv` 的虚拟机是一台固定容量的栈式解释器：读入 `.class`，找到 `main`，用操作数栈跑字节码。没有 JIT，也没有垃圾回收——进程结束时整堆一次释放。

#### 它在管线里的位置

```
.class → 类加载 → <clinit> → main 栈帧 → exec_loop → stdout
```

入口是 `vm_run_class(classpath, entry, trace)`：

1. classpath 为空时，用入口文件所在目录（纯类名则用 `"."`）
2. `cl_create` 建加载器；路径形式走 `cl_load_file`，类名形式走 `cl_load`
3. 按名字找 `main`，必须带 `Code`
4. 先 `ensure_initialized` 跑 `<clinit>`，再压入入口帧，`execute` 直到帧栈回到 0

#### 运行时长什么样

```
Vm
 ├─ ClassLoader          应用类加载器（classpath 根 + 已加载缓存）
 ├─ Frame[64]            调用栈；当前帧 = frames[frame_count - 1]
 ├─ Obj[512]             堆：字符串、数组、实例；句柄就是下标
 └─ exec_loop            取指—分派；trace 非 0 时打印 pc / opcode / 栈顶
```

点开子节点看各类加载、帧与值、堆上三种对象，以及解释循环怎么建帧调用方法。

#### 和完整 JVM 差在哪

- 值只有 `int` / 引用 / `null`，没有 `long`、`float`、`double`
- `java/*` 不从磁盘加载；`System.out` 与 `println` 在解释器里特判
- 操作数栈、局部表、帧数、堆槽都是编译期常量上限，不读 `max_stack` 做动态扩容

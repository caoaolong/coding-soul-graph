### 虚拟机：HotSpot 运行时结构

> JVM 进程由类加载子系统、运行时数据区、执行引擎三部分构成，输入是 Class 文件。

![HotSpot 运行时结构](images/arch-hotspot.svg)

- Verifier 读 StackMapTable 做字节码类型检查
- 数据区按线程共享 / 私有划分；执行引擎含解释器、JIT、GC 与异常处理


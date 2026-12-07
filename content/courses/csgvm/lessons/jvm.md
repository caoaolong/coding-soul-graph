### 端到端总览

> 源码 → javac 前端 → Class 文件 → HotSpot 运行时；Class 文件是编译期与运行时之间唯一的二进制契约。

![产品级编译器与 JVM 端到端总览](images/arch-overview.svg)

- 三段各有独立可验证的产物：语法树 / `.class` 二进制 / 运行时状态
- 向下展开「编译器」与「虚拟机」


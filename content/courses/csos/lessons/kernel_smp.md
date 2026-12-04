### SMP

> SMP 是 Symmetric Multi-Processing，中文叫对称多处理。

它指一台计算机里有多个 CPU 或多个 CPU 核心，这些核心地位对等，都由同一个操作系统统一管理，并且共享同一块物理内存和 I/O 资源。

#### 多核架构

+ SMP：所有核心平等，一个 OS 统一调度，共享内存
+ AMP：不同核心分工不同，可能各跑各的系统/任务，资源不一定共享

![](images/SMP.svg)

#### BSP

> BSP：Bootstrap Processor，引导处理器

+ 在 MP 系统 power-up 或 RESET​ 后，由系统硬件动态选择的处理器之一。
+ 它的 IA32_APIC_BASE MSR 中 BSP flag 被置位。
+ 它执行 BIOS/bootstrap 代码，配置 APIC 环境、建立系统级数据结构，并启动、初始化 AP。
+ 之后 BSP 继续执行操作系统初始化代码。

#### AP

> AP：Application Processor，应用处理器

+ 上电或复位后，除 BSP 之外的其余处理器都被指定为 AP。
+ 它们的 IA32_APIC_BASE MSR 中 BSP flag 清零。
+ AP 完成最小自配置后，等待来自 BSP 的启动信号，典型是 `SIPI​` 消息。
+ 收到 `SIPI` 后执行 AP 配置代码，最终进入可被 OS 调度的状态。
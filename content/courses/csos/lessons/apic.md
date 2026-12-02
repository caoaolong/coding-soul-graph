# APIC 与多核 SMP

多核启动是「一个核先醒，其余核被逐个叫醒」的过程：BSP（启动处理器）完成初始化，再通过 APIC 把 AP（应用处理器）拉到统一入口。

## 核心概念

- LAPIC：每个核私有的中断控制器，管定时器、核间中断（IPI）
- IOAPIC：负责把外部设备 IRQ 路由到各核
- ACPI 表：提供处理器拓扑等硬件描述，`init_acpi` 是多核信息来源
- AP 启动蹦床：一段低地址实模式代码，把 AP 从实模式带到长模式再汇合
- 同步原语：多核共享内核数据必须靠自旋锁保护

## 源码导读

| 路径 | 作用 |
| --- | --- |
| `src/kernel/acpi.c`、`src/inc/kernel/acpi.h` | ACPI 表解析 |
| `src/kernel/acpi/lapic.c`、`acpi/timer.c` | LAPIC 与 APIC 定时器 |
| `src/kernel/ioapic.c`、`src/inc/kernel/apic/` | IOAPIC 与 APIC 定义 |
| `src/kernel/smp.c`、`smp_trampoline.S` | AP 启动与多核汇合 |
| `src/inc/kernel/spinlock.h`、`cpu.h` | 自旋锁与每 CPU 数据 |

## 初始化顺序（对照 `kernel_main`）

`init_acpi` → `init_lapic` → `init_ioapic` → 键盘鼠标 → APIC 定时器 → 调度器就绪后 `init_smp` 拉起其余核。

## 阅读要点

重点看 AP 的「二次进入」路径：同一套 GDT/IDT/页表如何被每个核复用，以及每 CPU 数据怎样避免核间踩踏。

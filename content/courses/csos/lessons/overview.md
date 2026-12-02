# 系统全景与启动链

CSOS 是一套手写 x64 多核操作系统：UEFI 引导程序把内核加载进内存，内核完成从内存管理到文件系统的一系列初始化，最后进入用户态，跑起合成器、终端与文件管理器。

## 一条主线看全貌

1. 固件运行 UEFI 引导应用（`BOOTX64.EFI`）
2. 引导层解析配置、准备图形信息，加载 ELF 内核
3. 内核入口 `kernel_main(boot_info)` 按固定顺序初始化各子系统
4. 创建首批内核任务，进入用户态的 `init`
5. 用户态服务（合成器）与程序（终端、文件管理器、命令）跑起来

## 内核初始化顺序（源码实证）

`src/kernel/kernel.c` 的 `kernel_main` 就是全系统的目录：

- 描述符与入口：`init_gdt` → `init_idt` → `init_syscall`
- 内存：`init_pci`（早期枚举）→ `init_pmm` → `init_vmm` → `init_heap`
- 中断与多核：ACPI → LAPIC/IOAPIC → 键盘鼠标 → APIC 定时器 → `init_sched` → `init_smp`
- 存储与文件：`init_ata` → `init_vfs` → 设备与分区 → 挂载
- 收尾：创建 `init` 用户任务与 USB 任务，开中断

## 源码导读

| 路径 | 作用 |
| --- | --- |
| `Makefile` | 整体构建：内核、init、合成器、终端、文件管理器、命令 |
| `src/kernel/kernel.c` | 内核总入口，子系统初始化顺序 |
| `edk2/CsosBootPkg/` | UEFI 引导应用 |
| `src/services/`、`src/clients/`、`src/cmd/` | 用户态服务、客户端与命令 |

## 阅读要点

先把 `kernel_main` 从头读到尾，在图谱里对照每个 `init_*` 对应的知识点，后面的学习就是逐个展开。

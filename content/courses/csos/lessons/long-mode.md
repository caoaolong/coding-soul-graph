# 进入 Long Mode

x86_64 内核运行在 Long Mode（64 位长模式）。从引导交棒到 64 位 C 代码之间，有一段必须用汇编完成的切换工作：建临时页表、开 PAE 与长模式位、加载 GDT、远跳转。

## 核心概念

- 控制寄存器链：`CR4.PAE` → `EFER.LME` → `CR0.PG` 的开启顺序
- 启动期临时页表：先恒等映射一段，保证切换瞬间取指不断流
- GDT 在长模式下仍然要加载，段寄存器语义变了但描述符表不可省
- 切换完成后设置内核栈，进入 C 入口

## 源码导读

| 路径 | 作用 |
| --- | --- |
| `examples/long-mode/` | 独立的最小实验：`boot.S`、`bootloader.S`、`kernel.S` 与各自链接脚本 |
| `src/kernel/entry.S` | 正式内核的汇编入口 |
| `src/kernel/memory/boot_paging.c` | 启动期页表相关代码 |
| `src/inc/kernel/kernel_layout.h`、`config.h` | 内核地址布局与配置常量 |

## 学习方法

先把 `examples/long-mode` 当实验读：它把引导扇区、加载器、内核三段拆开，每个文件都很短，适合逐条指令跟踪。理解最小路径后，再看正式内核 `entry.S` 如何在同一位置衔接 `kernel_main`。

## 阅读要点

切换长模式最容易错的是「开分页的下一条指令还落在已映射地址里」。读代码时专门盯住这几条指令前后的地址安排。

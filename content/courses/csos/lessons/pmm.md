# 物理内存管理

内核要先把「内存有多少、哪段能用」摸清，再把物理内存切成一页页可分配的帧。PMM（物理内存管理器）就是这本账。

## 核心概念

- 内存布局来源：引导期通过 `boot_info` 传入的固件内存图
- 页帧：以 4 KiB 为单位编号管理
- 位图分配器：一位对应一帧，置位表示占用，结构简单、易验证
- 预留区：内核镜像、启动数据、显存等区域不能被分出去

## 源码导读

| 路径 | 作用 |
| --- | --- |
| `src/kernel/memory/pmm.c` | PMM 初始化与对外接口 |
| `src/kernel/memory/pmm_allocator.c`、`pmm_allocator_bitmap.c` | 分配器实现（位图策略） |
| `src/kernel/memory/bitmap.c` | 位图基础操作 |
| `src/inc/kernel/memory/pmm.h`、`pmm_allocator.h`、`bitmap.h` | 数据结构与接口 |

## 在启动链中的位置

`init_pmm(boot_info)` 在 PCI 早期枚举之后、`init_vmm` 之前：先有物理帧账本，虚拟内存管理才能向它要页来建页表。

## 阅读要点

- 内存图里哪些类型被标记为可用，引导数据所在页如何保留
- 分配/释放如何保证不把同一帧发出去两次——这是后面所有子系统的地基

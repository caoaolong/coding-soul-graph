# ELF 加载

内核不是裸二进制，而是一个 ELF64 可执行文件。引导层和内核运行时都需要理解 ELF 格式：前者负责把内核装进内存，后者在加载用户程序时还会再用。

## 核心概念

- ELF 头：标识格式、入口地址、程序头表位置
- 程序头（Program Header）：描述每个段如何映射到内存，重点看 `PT_LOAD` 段
- 段的三个地址概念：文件偏移、虚拟地址、内存大小（含 BSS 清零）
- 入口点：内核链接脚本约定入口符号 `_start`

## 源码导读

| 路径 | 作用 |
| --- | --- |
| `edk2/CsosBootPkg/Application/EfiBoot/ElfLoader.*` | 引导期加载内核 ELF |
| `edk2/CsosBootPkg/Include/IndustryStandard/Elf64.h`、`ElfCommon.h` | ELF64 结构定义 |
| `src/inc/kernel/elf.h` | 内核侧的 ELF 定义 |
| `src/kernel/kernel.ld` | 内核链接脚本：段布局与入口 |

## 加载流程（对照源码梳理）

1. 读 ELF 头，校验魔数与类型
2. 遍历程序头，把 `PT_LOAD` 段逐段拷到目标物理地址
3. 对文件大小小于内存大小的部分清零（BSS）
4. 取入口地址，交棒给内核汇编入口

## 阅读要点

先用 `readelf -l` 看一眼编出来的 `kernel.elf` 程序头，再回头读 `ElfLoader` 的循环，两边对照最容易懂。

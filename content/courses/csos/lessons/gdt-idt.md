# GDT 与 IDT

描述符表是 CPU 找「规则」的地方：GDT 管段与特权级上下文（含 TSS），IDT 管中断/异常来了跳哪去。内核一进来就先立这两张表。

## 核心概念

- GDT：内核/用户代码段与数据段、TSS 描述符；长模式下主要剩特权级与系统段意义
- TSS：保存 Ring 切换时的内核栈指针，是进用户态与任务切换的地基
- IDT：256 个门，异常、IRQ、系统相关入口各就各位
- 加载时机：`kernel_main` 里 `init_gdt`、`init_idt` 排在最前，因为后面任何例外都要靠它们

## 源码导读

| 路径 | 作用 |
| --- | --- |
| `src/kernel/gdt.c`、`src/inc/kernel/gdt.h` | GDT 与 TSS 的建立 |
| `src/kernel/idt.c`、`src/inc/kernel/idt.h` | IDT 的建立与注册接口 |
| `src/inc/kernel/tss.h`、`cpu.h` | TSS 结构与每 CPU 状态 |
| `src/kernel/enter_user.S` | 利用这套描述符进入用户态的汇编衔接 |

## 阅读要点

- 看 TSS 里栈指针在任务切换时如何被更新，这直接连到后面的「任务与调度」
- 看 IDT 注册的是哪一组汇编入口桩，下一节的中断处理会顺着这些入口桩展开

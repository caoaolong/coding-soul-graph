### 中断描述符表

> IDT（Interrupt Descriptor Table）是保护模式与长模式下的「中断向量表」：向量 n 对应第 n 个表项，表项称为**门（Gate）**，写明该中断的服务例程（ISR）入口地址与所用代码段。长模式下每项 16 字节、共 256 项，表位置由 IDTR 指向。

#### 表结构

![](images/IDT_table.svg)

- 每项 16 字节 → 向量号 × 16 就是表内偏移，`+4080` 恰是第 255 项
- 与 GDT 不同，第 0 项不是空描述符，每个向量都要有真实的门

#### 门描述符（IA-32，8 字节）

![](images/IDT_gate32.svg)

- **Offset** 被拆成 0~15 与 16~31 两段，拼起来才是 32 位入口地址
- **Selector** 必须指向 GDT 里的代码段
- **P** 必须为 1；**DPL** 只管 `int` 指令的准入级别，硬件中断不看 DPL

#### 门描述符（x64，16 字节）

![](images/IDT_gate64.svg)

- **Offset** 改成三段：0~15、16~31、32~63，拼接出 64 位入口地址
- 标志位布局与 IA-32 完全一致，只是整体落在低 8 字节里
- 图中标 Reserved 的那个字节，低 3 位实际是 **IST** 索引（本项目置 0，沿用当前栈）

#### 门类型

| GateType | 门 | 差别 |
|---|---|---|
| `0xE` | 64 位中断门 | 进入 ISR 时清 IF，自动关中断 |
| `0xF` | 64 位陷阱门 | 不清 IF |
| `0xC` | 64 位调用门 | 长模式下基本不用 |

- IA-32 另有 `0x5` 任务门（Offset 恒为 0）、`0x6` / `0x7` 16 位门
- 系统调用用 `0xE` + DPL3，用户态才 `int` 得进来

#### IDTR

![](images/IDTR.svg)

- **Limit**：表长 − 1；256 项 × 16 字节 → `0xFFF`
- **Base**：线性地址；Limit 只有 16 位，意味着整张表最大只能到 64 KiB
- 只能用 `lidt` 加载

#### 初始化

```c
typedef struct idt_entry {
    uint16_t offset_low;   // 0~15
    uint16_t selector;     // 16~31
    uint8_t  ist;          // 32~39（只用低 3 位）
    uint8_t  type_attr;    // 40~47：P | DPL | GateType
    uint16_t offset_mid;   // 48~63
    uint32_t offset_high;  // 64~95
    uint32_t reserved;     // 96~127，必须为 0
} __attribute__((packed)) idt_entry_t;

void set_interrupt_gate(int vector, uint64_t offset,
                        uint16_t selector, uint16_t attr) {
    idt_entry_t *entry = &idt[vector];
    entry->offset_low  = offset & 0xFFFF;
    entry->selector    = selector;
    entry->ist         = attr & 0x07;
    entry->type_attr   = (attr >> 8) & 0xFF;
    entry->offset_mid  = (offset >> 16) & 0xFFFF;
    entry->offset_high = (offset >> 32) & 0xFFFFFFFF;
    entry->reserved    = 0;
}
```

#### 装载

```c
__asm__ volatile("lidt %0" : : "m"(idtr) : "memory");
```

- 与 `lgdt` 不同，`lidt` 之后**不用**刷新段寄存器：CS 由硬件按门里的 Selector 自动装载


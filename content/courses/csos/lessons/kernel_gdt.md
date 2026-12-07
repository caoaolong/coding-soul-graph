### 全局描述符表

> GDT（Global Descriptor Table）是 x86 用来描述内存段的描述符数组，由 GDTR 指向。长模式下分段寻址已基本退役，但 GDT 仍必须存在：没有合法的代码段描述符，CS 就无法装载，远跳转与中断会直接 triple fault。

#### 表结构

![](images/GDT_table.svg)

- 每项 8 字节，选择子 = 索引 × 8，低 2 位是 RPL
- 第 0 项恒为 Null 描述符，选择子 `0x00` 表示「空」

#### 段描述符

![](images/GDT_segment.svg)

- Base / Limit 各被拆成三段，塞进这 8 个字节里
- 长模式下 Base、Limit 不再参与地址计算，真正起作用的只有 Access Byte 与 Flags

#### 访问字节

![](images/GDT_access.svg)

| 位 | 字段 | 含义 |
|---|---|---|
| 7 | P | 段是否存在；访问 P=0 的段触发 #NP 异常 |
| 6~5 | DPL | 特权级 0~3，0 为内核态，3 为用户态 |
| 4 | S | 0 = 系统段（TSS / LDT / Call Gate），1 = 代码或数据段 |
| 3 | E | 1 = 代码段，0 = 数据段 |
| 2 | DC | 数据段：方向位，1 表示向下增长（栈）；代码段：一致性位 |
| 1 | RW | 代码段：可读位；数据段：可写位 |
| 0 | A | 访问位，CPU 访问过该段后置 1 |

#### 标志符

![](images/GDT_flags.svg)

- **G**：粒度，0 = 1 字节，1 = 4 KiB
- **DB**：0 = 16 位段，1 = 32 位段
- **L**：1 = 64 位代码段（此时 DB 必须为 0）

#### GDTR

![](images/GDTR.svg)

- **Limit**：表长 − 1，最大 65535，即最多 8192 项
- **Base**：线性地址（不是物理地址）；32 位模式占 4 字节，64 位模式占 8 字节
- 只能用 `lgdt` 加载

#### 初始化

| 选择子 | 描述符 | 属性要点 |
|---|---|---|
| `0x00` | Null | 全 0，必须占位 |
| `0x08` | 内核代码 | `P · DPL0 · S=1 · E=1 · RW=1 · L=1 · G` |
| `0x10` | 内核数据 | `P · DPL0 · S=1 · E=0 · RW=1 · G` |

```c
typedef struct gdt_entry {
    uint16_t limit_low;    // 0~15
    uint16_t base_low;     // 16~31
    uint8_t  base_middle;  // 32~39
    uint8_t  access;       // 40~47
    uint8_t  granularity;  // 48~55：Limit 高位(0~3) + Flags(4~7)
    uint8_t  base_high;    // 56~63
} __attribute__((packed)) gdt_entry_t;

void set_gdt_entry(int selector, uint32_t base, uint32_t limit, uint16_t attr) {
    if (limit > 0xFFFFF) {          // 超过 1 MiB 自动切 4 KiB 粒度
        attr |= SEG_ATTR_G;
        limit >>= 12;
    }
    gdt_entry_t *entry = &gdt[selector >> 3];
    entry->limit_low   = limit & 0xFFFF;
    entry->base_low    = base & 0xFFFF;
    entry->base_middle = (base >> 16) & 0xFF;
    entry->access      = attr & 0xFF;
    entry->granularity = ((attr >> 8) & 0xF0) | ((limit >> 16) & 0x0F);
    entry->base_high   = (base >> 24) & 0xFF;
}
```

#### 装载

```c
__asm__ volatile("lgdt %0" : : "m"(gdtr) : "memory");

/* CS 不能直接 mov：远返回强制重载 CS，之后再刷新数据段寄存器 */
__asm__ volatile(
    "pushq %[cs]\n\t"
    "leaq 1f(%%rip), %%rax\n\t"
    "pushq %%rax\n\t"
    "lretq\n\t"
    "1:\n\t"
    "movw %[ds], %%ax\n\t"    /* 同一段选择子写入 ds / es / ss / fs / gs */
    ...
);
```

- `lgdt` 只改 GDTR，段寄存器里的隐藏描述符缓存仍是旧的，所以必须重载

- 代码段只能靠 `jmp far` / `call far` / `iret` / `lret` 切换，这里用 `lretq` 完成一次跨段返回
### 硬件计数器

> 8253/8254 PIT 是 x86 上的可编程间隔定时器：3 个独立的 16 位减法计数器共用 `1.193182 MHz` 输入时钟，写入初值后递减，计数到 0 时由 `OUT` 引脚给出信号。Ch0 接 8259A 的 **IRQ0**，是 OS 的时钟心跳来源。

#### 结构与中断链

![](images/PIT_8253.svg)

- 三个通道结构相同，各带 `CLK` / `GATE` / `OUT`；对外只有 `0x40`~`0x43` 四个端口
- 先 `outb(0x43, 控制字)` 选通道与模式，再向数据口分两次写入 16 位初值（先低后高）
- 链路：`OUT0 → IRQ0 → 向量 0x20 → IDT → handler_timer → jiffies / 调度`

#### 控制字与通道

![](images/PIT_control_word.svg)

| 通道 | 数据口 | 用途 |
|---|:---:|---|
| 0 | `0x40` | 周期时钟中断（Mode 3），接 IRQ0 |
| 1 | `0x41` | 早期 DRAM 刷新，已弃用 |
| 2 | `0x42` | 蜂鸣器 / 单次定时（Mode 0），`0x61` 读 OUT |

- `divisor = 1193182 / 目标频率`，16 位上限 65535，故最低约 `18.2 Hz`
- `0x36` = Ch0 / 先低后高 / Mode 3 / 二进制；`0xB0` = Ch2 / 先低后高 / Mode 0

```c
outb(0x43, 0x36);                 /* Ch0, Mode 3 */
outb(0x40, (uint8_t)(divisor));        /* 低字节 */
outb(0x40, (uint8_t)(divisor >> 8));   /* 高字节 */
```

#### 在 CSOS 中的位置

- 默认时钟走 **LAPIC Timer**（周期、per-CPU）；PIT 只保留两条用途：可选的 Ch0 legacy 时钟、Ch2 的 10 ms 校准窗口
- 校准：`pit_ch2_oneshot_start(10)` → `lapic_timer_calib_start()` → 等 `pit_ch2_expired()` → 读 `lapic_timer_current()` 换算每核计数初值
- 每次 tick：`jiffies++`、`sched_wake_sleepers()`，最后 `lapic_eoi()` 放行下一次中断
- 全程只使用端口 I/O（`outb` / `inb`），不涉及 MMIO

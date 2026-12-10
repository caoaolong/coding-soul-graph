### 时间戳计数器

> TSC（Time Stamp Counter）是 CPU 内部的 64 位计数器，每个时钟周期 +1，用 `RDTSC` 读入 `EDX:EAX`。它不占端口、不走 MMIO、也不产生中断，只给出单调递增的「滴答数」；要变成时间，必须先用一段已知时长标定频率。

#### 校准：借 PIT 的 10 ms 窗口

![](images/TSC_calibration.svg)

- `init_apic_timer()` 里同一个窗口同时标定两个数：APIC Timer 的计数初值与 `tsc_freq`
- 窗口首尾各读一次 `rdtsc()`：`tsc_freq = (tsc_t1 − tsc_t0) × 1000 / 10`
- `tsc_set_hz()` 写入频率，并把当前 `rdtsc()` 记为 `g_tsc_base` 作为时间零点
- BSP 只校准一次；AP 用 `apic_timer_start_calibrated()` 复用同一份 `g_tsc_hz`

#### 读取与换算

![](images/TSC_monotonic.svg)

- `cpu.h` 用 `lfence; rdtsc`：先定序再取数，避免乱序执行污染时间戳
- `Δ = rdtsc() − g_tsc_base`，拆成商 `q` 与余数 `r` 再乘 `1000000`，避免 64 位溢出

```c
c = rdtsc() - g_tsc_base;
q = c / g_tsc_hz;
r = c % g_tsc_hz;
return q * 1000000ull + (r * 1000000ull) / g_tsc_hz;
```

- 只保证**差值**有效；`g_tsc_hz == 0` 时退回 `uptime_ms() × 1000`
- 与 `jiffies` 分工：tick 累积驱动调度 / `msleep` / 超时，TSC 给网络 RX 与 ping 打微秒时间戳

### 驱动绑定

> `pci_bind_drivers()` 把「扫描出的设备」和「登记过的驱动」按 4 个字段匹配，命中后只往 `pci_dev_t.bound` 写一个指针。扫描阶段不碰驱动，驱动初始化时才回头认领 —— 绑定与硬件使能是两件事。

![设备表与驱动表经 pci_bind_drivers 匹配，写入 bound 后 e1000_find 的两条认领路径](images/PCI_drivers.svg)

#### 两张全局表

- `g_pci_devs[]`：`init_pci()` 枚举出来的设备，最多 `PCI_MAX_DEVICES = 32`
- `g_pci_drvs[]`：`pci_register_driver()` 登记的驱动指针，最多 `PCI_MAX_DRIVERS = 16`
- 驱动是**静态常量**，内核只存指针；登记时校验 `name` / `probe` 非空，满了返回 -1

`init_pci()` 只扫描并使能，**不绑定、不打印清单**；每个驱动在自己的初始化函数里登记完再调 `pci_bind_drivers()`，所以认领发生在驱动就绪之后。

#### 四个匹配字段

`pci_driver_t` 的四个字段全部支持通配，写成通配就跳过该项比较：

| 字段 | 通配值 | 说明 |
|---|---|---|
| `vendor` | `0xFFFF` | 厂商 ID |
| `device` | `0xFFFF` | 设备 ID |
| `class_code` | `0xFF` | 大类（如显示控制器） |
| `subclass` | `0xFF` | 子类 |

四个字段都过了，还要 `drv->probe(d) == 0` 才算认领成功。`e1000_probe` 会在这一步检查 BAR0 是否存在、是不是 MMIO、大小够不够 —— **字段匹配只筛身份，probe 才确认「能不能驱动」**。

#### 绑定只写一个指针

```c
for (i = 0; i < g_pci_count; i++) {
    pci_dev_t *d = &g_pci_devs[i];
    if (d->bound != NULL) continue;      /* 已被认领，先到先得 */
    for (j = 0; j < g_pci_ndrv; j++) {
        const pci_driver_t *drv = g_pci_drvs[j];
        if (drv->vendor     != 0xFFFF && drv->vendor     != d->vendor)     continue;
        if (drv->device     != 0xFFFF && drv->device     != d->device)     continue;
        if (drv->class_code != 0xFF   && drv->class_code != d->class_code) continue;
        if (drv->subclass   != 0xFF   && drv->subclass   != d->subclass)   continue;
        if (drv->probe(d) == 0) { d->bound = drv; break; }
    }
}
```

- `d->bound != NULL` 直接跳过 → **先登记的驱动优先**，后面的驱动不会再抢
- 命中后 `break`，一台设备只绑一个驱动
- 全程不写配置空间、不映射 BAR；硬件使能在 `e1000_init` 里由 `pci_enable()` 单独做

#### 两条认领路径

`e1000_find()` 遍历设备表，先问绑定结果，再兜底按 ID 重新探测：

```c
for (i = 0; i < pci_count(); i++) {
    const pci_dev_t *d = pci_get(i);
    if (d == NULL) continue;
    if (d->bound == &g_e1000_driver) return d;                  /* 快路径 */
    if (d->vendor == E1000_VENDOR && d->device == E1000_DEVICE &&
        e1000_probe(d) == 0) return d;                          /* 慢路径 */
}
```

| | 快路径 | 慢路径 |
|---|---|---|
| 判据 | `bound == &g_e1000_driver` | ID 相等 + `probe` 通过 |
| 依赖 | 登记与绑定都成功 | 不依赖 `bound` |
| 代价 | 一次指针比较 | 每个设备都要跑一次 probe |

慢路径覆盖这几种情况：注册失败（表满）、别的驱动先抢走、`bound` 被清空、或驱动初始化根本没走到绑定。它只是**找到一台能用的设备**，并不会回头补写 `bound`。

#### 为什么要分两步

- 扫描是早期动作，那时驱动多半还没初始化；把「发现设备」和「谁来处理它」拆开，顺序就不敏感了
- `bound` 是唯一的认领记录，`pci_dump_devices()` 能直接打印每台设备挂了哪个驱动
- 驱动侧保留 ID + probe 兜底，某条绑定链路出问题时网卡仍然可用 —— 代价是慢路径多跑一次 probe

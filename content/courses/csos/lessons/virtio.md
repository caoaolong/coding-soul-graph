# Virtio 传输框架

Virtio 是虚拟机里 Guest 与 Host 之间交换数据的一套**半虚拟化 I/O 标准**：设备不再伪装成真实硬件，而是暴露出精简的寄存器接口，由 Guest 驱动与 QEMU/KVM 后端协作。所有 virtio 设备都以 **PCI 设备**的形式挂在 PCI 总线上（厂商号 `0x1AF4`）。

![Virtio 传输框架](images/virtio.svg)

## 关键点

- **不是真实硬件**：Guest 看到的是 PCI 配置空间里的 virtio 能力（capability），真正的数据搬运在 QEMU 后端完成。
- **传输走 PCI**：现代 virtio 通过 PCI 配置空间里 `type=4` 的 `device` capability 拿到设备寄存器 BAR，MMIO 读写。
- **核心是 virtqueue / vring**：驱动与设备各维护一张描述符环，通过 `descriptor → available → used` 三段结构提交请求、回收结果，避免逐个寄存器轮询。

## 现代 vs Legacy

| | Legacy (`0x10xx`) | Modern (`0x104x/0x1050`) |
|---|---|---|
| 寄存器 | 固定偏移（`0x00` 起） | BAR 内 capability 定位 |
| 特性协商 | 32 位特性位 | `VIRTIO_F_VERSION_1` 等 |
| CSOS | 兼容 `0x1010` | 主要走 `0x1050` |

## 状态机

设备启动要按顺序置位 `ACK → DRIVER → FEATURES_OK → DRIVER_OK`，任一步失败即 `FAILED`。CSOS 的 `virtio_gpu.c` 里用 `vg_pci_probe` 识别厂商号、`vg_find_caps` 遍历 capability 找到 common/notify/isr/device 四类寄存器区。

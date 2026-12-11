# Virtio-GPU 驱动

Virtio-GPU 是 CSOS 里**真正实现的** virtio 驱动（`src/kernel/gpu/virtio_gpu.c`），厂商 `0x1AF4`、设备号 `0x1050`（modern）/ `0x1010`（legacy）。它把 QEMU 提供的虚拟显卡抽象成一块可映射的显存，交给 framebuffer 显示。

![Virtio-GPU 驱动](images/virtio_gpu.svg)

## 接入方式

- **作为 PCI 驱动注册**：`pci_register_driver(&vgpu_driver)`，`probe` 里校验厂商/设备号并确认存在非 I/O 的 BAR。
- **映射显存**：`vg_map_bar` 把 BAR 物理地址页对齐映射到内核虚拟地址，得到命令/响应区。
- **命令走 virtqueue**：`RESOURCE_CREATE_2D → ATTACH_BACKING → SET_SCANOUT → RESOURCE_FLUSH` 依次提交，最后 `flush` 把画面刷上屏。

## 关键命令

| 命令 | 作用 |
|---|---|
| `0x0100 GET_DISPLAY_INFO` | 读屏幕分辨率 |
| `0x0101 RESOURCE_CREATE_2D` | 创建 2D 资源（显存对象） |
| `0x0106 ATTACH_BACKING` | 把 Guest 物理页挂到资源 |
| `0x0103 SET_SCANOUT` | 资源绑定到扫描输出 |
| `0x0104 RESOURCE_FLUSH` | 触发刷新 |

## 与其它 GPU 的关系

CSOS 的显示子系统 `display.c` 用 `display_set_ops(wait_vblank, flush)` 抽象了不同的 GPU：bochs 和 virtio-gpu 二选一。`virtio_gpu_start()` 探测到设备后就把 `flush` 换成 `virtio_gpu_flush`，其余渲染代码无需关心底层是哪种显卡。

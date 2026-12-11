# Virtio-Blk 驱动

Virtio-Blk 是 virtio 里的**虚拟块设备**：Guest 把它当成一块磁盘，读写请求经 virtqueue 交给 Host 后端落到真实磁盘/镜像文件。厂商 `0x1AF4`，设备号 `0x1001`（legacy）/ `0x1042`（modern）。

![Virtio-Blk 驱动](images/virtio_blk.svg)

## 在 CSOS 里的位置

CSOS 的 `pci_ids.c` 已登记了这些设备名（`{0x1AF4, 0x1001, "Virtio block"}`、`{0x1AF4, 0x1042, "Virtio block (modern)"}`），但**尚未实现独立的 virtio-blk 驱动**——磁盘读写目前走的是 ATA/AHCI 那套真实/半虚拟控制器。这里把它作为「磁盘驱动的虚拟化分支」列入图谱，与已实现的 virtio-gpu 对照。

## 概念结构

- **块语义**：以扇区为单位的读写，天然适合 virtqueue 的 `request + data + status` 三段描述符。
- **队列模型**：典型命令是 `VIRTIO_BLK_T_IN(0)/T_OUT(1)`，请求结构里带 `type + sector + data + status`。
- **与 virtio-gpu 同源**：都挂在 virtio 框架下、都走 PCI 传输，只是命令集和消费方不同（磁盘 vs 显示）。

## 与 ATA/AHCI 的关系

| 路径 | 控制器 | 特点 |
|---|---|---|
| 传统磁盘 | IDE/PATA、SATA/AHCI、NVMe | 真实控制器或仿真 |
| 虚拟磁盘 | virtio-blk | 半虚拟化，零仿真开销，最快 |

virtio-blk 省掉了 ATA/AHCI 寄存器仿真，是 QEMU 里性能最优的块设备形态。

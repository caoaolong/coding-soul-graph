# VFS 与挂载

VFS 是文件世界的统一门面：上层的 open/read/write 只面对统一接口，下层可以是磁盘文件系统、内存文件系统，也可以是设备与管道。

## 核心概念

- 统一接口：不同后端实现同一组操作表，调用方不关心背后是谁
- 挂载：把一个文件系统实例接到目录树的某个点上，路径解析走到挂载点就切换后端
- 特殊文件系统：devfs 管设备节点，ramfs 管内存文件，pipefs 管管道，各有明确分工
- 路径解析：从根开始逐级查目录项，跨挂载点时切换到目标文件系统

## 源码导读

| 路径 | 作用 |
| --- | --- |
| `src/kernel/fs/vfs.c`、`src/inc/kernel/fs/vfs.h` | VFS 核心与路径解析 |
| `src/kernel/fs/mount.c`、`mount.h` | 挂载管理 |
| `src/kernel/fs/devfs.c`、`ramfs.c`、`pipefs.c`、`pipe.c` | 特殊文件系统与管道 |
| `src/inc/kernel/fs/` 其余头文件 | 各后端的接口约定 |

## 初始化顺序（对照 `kernel_main`）

`init_ata` 之后：`init_vfs` → `init_vdev` → `init_devfs` → `init_devices` → `init_partitions` → `init_mounts`。先有框架，再注册设备与分区，最后把根文件系统挂上。

## 阅读要点

打开一个磁盘文件的完整路径：fd 分配 → 路径解析 → 跨挂载 → 落到具体文件系统操作表。抓住「操作表」这个核心抽象，下一节的 FAT32/ext4 就是往框架里填实现。

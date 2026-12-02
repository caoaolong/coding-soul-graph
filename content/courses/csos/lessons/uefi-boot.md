# UEFI 引导

固件不会直接运行内核，它先运行磁盘 EFI 分区里的 UEFI 应用。CSOS 的这层引导位于 `edk2/CsosBootPkg/`，产物为 `BOOTX64.EFI`。

## 引导层要解决的问题

- 读取启动配置（磁盘上的 `csos.cfg` 与 NVRAM 变量）
- 通过 GOP（Graphics Output Protocol）拿到帧缓冲等显示信息
- 把内核 ELF 文件读入内存并解析（下一节展开）
- 整理一份 `boot_info` 交给内核，退出固件服务后跳入内核入口

## 源码导读

| 路径 | 作用 |
| --- | --- |
| `edk2/CsosBootPkg/Application/EfiBoot/Main.c` | 引导应用入口 |
| `.../BootConfig.*`、`SetupNvData.h` | 启动配置与设置变量 |
| `.../BootGraphics.*`、`EdidParse.*` | 图形模式与显示器信息解析 |
| `.../SetupUtility.*` | 设置界面相关逻辑 |
| `edk2/CsosBootPkg/Application/GopMode/` | 独立的 GOP 模式工具 |
| `src/inc/fbinfo.h` | 帧缓冲信息的数据结构约定 |

## 与内核的衔接

内核入口签名是 `kernel_main(boot_info_t *boot_info)`：引导期收集的内存、图形、配置信息都浓缩在这份结构体里传递。理解引导层，重点就是看清「哪些信息在进内核之前必须备好」。

## 阅读要点

对照 `qemu/hda-contents/` 的目录结构看引导文件摆放：固件找的是固定路径 `EFI/BOOT/BOOTX64.EFI`，这也是 Makefile 要把 `EfiBoot.efi` 拷到那里的原因。

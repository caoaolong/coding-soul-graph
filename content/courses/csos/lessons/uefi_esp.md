### ESP

> ESP, EFI System Partition（EFI 系统分区），它是 UEFI 启动模式下专门用来放启动文件的一个特殊分区。

```text
ESP/
└── EFI/
    ├── BOOT/
    │   └── BOOTX64.EFI      ← 默认启动项（可移动设备必备）
    ├── Microsoft/
    │   └── Boot/
    │       └── bootmgfw.efi ← Windows 引导程序
    ├── ubuntu/
    │   └── grubx64.efi      ← Ubuntu 的 GRUB
    ├── fedora/
    │   └── shimx64.efi      ← Fedora 的 Secure Boot 垫片
    └── ...
```
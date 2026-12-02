# 构建与运行环境

先把系统编出来、跑起来，后面每个知识点都可以边改边验证。

## 工具链（仓库 README 锁定版本）

- GNU Make 4.4.1、QEMU 9.1.91
- x86_64-elf-gcc 13.2.0、GNU ld / objcopy 2.41
- MSVC VS2026：用于构建 EDK2 引导部分（`OVMF.fd` 与 `EfiBoot.efi`）

## 构建结构

根 `Makefile` 汇总各子目录的构建片段，统一产出：

- 内核 `build/kernel.elf`（链接脚本 `src/kernel/kernel.ld`，入口 `_start`）
- 用户程序：`init`、合成器 `compositor`、终端 `term`、文件管理器 `fm`、命令 `ls`/`cat`
- 用户程序共用同一份链接脚本 `src/user.ld`，想改用户态内存布局只改这一处

关键编译选项值得留意：`-ffreestanding`（无宿主环境）、`-mno-red-zone`、`-mcmodel=large`、`-O0 -g`（方便调试）。

## 运行要点

- `qemu/hda-contents/` 是磁盘镜像内容目录：`EFI/BOOT/BOOTX64.EFI`、内核与各用户程序 ELF 都放这里
- `qemu.bat` 与根目录 Makefile 的安装目标负责把产物拷进镜像目录
- init 二进制会以 blob 形式嵌入内核镜像，随内核一起被加载

## 动手观察

改一处内核串口日志输出，重新构建并在 QEMU 里确认变化，建立「改代码 → 构建 → 运行」的反馈闭环。

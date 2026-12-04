### AllocatePages 函数

#### 1. 函数签名
```c
EFI_STATUS
EFIAPI
AllocatePages (
    IN EFI_ALLOCATE_TYPE     Type,
    IN EFI_MEMORY_TYPE       MemoryType,
    IN UINTN                 Pages,
    IN OUT EFI_PHYSICAL_ADDRESS *Memory
);
```

#### 2. 参数解释

+ `AllocatePages`
    - `Type`：分配内存的方式
        * `AllocateAnyPages`：固件自己找一块可用的连续物理页
        * `AllocateAddress`： 从指定的物理地址处分配物理页
        * `AllocateMaxAddress`： 分配一块地址不高于某个值的物理页
    - `MemoryType`：预定义好的物理内存地址（见表格）
    - `Pages`：需要多少个物理页
    - `Memory`：该参数可以是输入参数也可以是输出参数
        * 入参时 `Memory`有效：如果分配成功则不变，失败则为值未定义
        * 入参时 `Memory`无效：成功时返回分配的物理页的起始地址

| 类型 | 用途 |
| --- | --- |
| `EfiLoaderCode` | BootLoader 自己的代码 |
| `EfiLoaderData` | BootLoader 数据（最常用） |
| `EfiBootServicesCode` | UEFI Boot Services 代码 |
| `EfiBootServicesData` | UEFI Boot Services 数据 |
| `EfiRuntimeServicesCode` | 运行时服务代码 |
| `EfiRuntimeServicesData` | 运行时服务数据 |
| `EfiConventionalMemory` | 普通可用内存（通常不直接分配） |
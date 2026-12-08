### 堆

> 堆是 `Vm` 里一块 `Obj heap[512]`。句柄就是下标，从 0 递增分配，不复用。进程结束 `heap_release` 释放每个对象挂着的数组和字段槽，没有标记-清除，也没有空闲链表。

#### 分配

```c
static int heap_alloc(Vm *vm, ObjKind kind) {
    if (vm->heap_count >= HEAP_CAP) return -1;   /* heap exhausted */
    int handle = vm->heap_count++;
    memset(&vm->heap[handle], 0, sizeof(Obj));
    vm->heap[handle].kind = (uint8_t)kind;
    return handle;
}
```

`heap_get` 拒绝越界，也拒绝 `OBJ_FREE`。正常路径不会把已分配对象改回 `FREE`；这个种类只是零初始化后的占位，防止把未分配槽当成对象。

#### 四种活对象

| kind | 节点 | 载荷 |
|---|---|---|
| `OBJ_STRING` | 字符串 | `text` 指向常量池 Utf8，另记 `cp_index` |
| `OBJ_INT_ARRAY` | 数组 | `length` + `ints[]` |
| `OBJ_STRING_ARRAY` | 数组 | `length` + `refs[]`（字符串句柄，`-1` 为 null） |
| `OBJ_INSTANCE` | 实例 | `inst_class` + `slots[]` |

字符串文本不拷贝，生命周期跟 `LoadedClass.bytes` 里的常量池走，所以堆释放时不 `free(text)`。数组缓冲和实例槽是堆自己 `malloc` 的，必须在 `heap_release` 里释放。

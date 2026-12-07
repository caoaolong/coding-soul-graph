### 中间表示树

> 本课的 IR **不是** Tiger 那套 `MOVE` / `TEMP` 指令树，而是语法分析直接产出的**高层次、已定型**的程序树：名字换成槽位、优先级噪声已消掉，但控制流与表达式形态仍接近源码。代码生成只读这棵树，写出 JVM 字节码。

#### 它在管线里的位置

```
源码 → Token → 解析器一边读 token 一边建 IR → codegen → .class
                      ↑
                 本课的「中间表示树」
```

- 没有单独的「AST → IR 降级」pass：`parse_program` 出来就是 `IrProgram`
- 表达式统一走 `ir_alloc_expr` 堆分配；语句、方法、局部表嵌在结构体里，由 `ir_free` 一次性拆干净
- 调试时可把整棵树 dump 成 JSON（`ir_to_json`），对照源码看槽位与 kind 是否对得上

#### 树长什么样

```
IrProgram                 一个 .java 文件 / 一个 class
 └─ IrMethod[]            方法列表
     ├─ IrParam[]         形参（同时预写入 locals 前几格）
     ├─ IrLocals          局部变量表（含参数）
     └─ IrStmt[]          方法体顶层语句
          ├─ expr         挂表达式子树 IrExpr
          └─ then/else    挂 IrBlock（语句数组）
```

点开图谱里的子节点，分别看各结构体的字段与职责；本页只建立整体图景。

#### 和「真正 AST」差在哪

| | 典型 AST | CSGVM 的 IR |
|---|---|---|
| 变量 | 还挂着名字字符串 | 已解析成 `slot`（局部表下标） |
| 类型 | 可能还要再跑一遍语义分析 | 声明/参数处已写入 `IrType` |
| 控制流 | `If` / `While` 节点 | `ST_IF` / `ST_WHILE` + `IrBlock` |
| `for` | 独立节点 | **降成** `ST_BLOCK{ init; while }` |
| 目的 | 忠实反映语法 | 方便 codegen 按 kind 发射指令 |

一句话：IR 仍是树，但已经站在「给虚拟机干活」这一侧。

### IR 程序

> `IrProgram` 是整棵 IR 的根：对应源文件里的一个 `class`，下面挂着全部方法。解析器入口 `parse_program` 填好它之后，编译器其余阶段只认这一份结构。

#### 核心结构

```c
typedef struct {
    char *class_name;       /* class Foo → "Foo"，IR 拥有这份字符串 */
    const char *src_name;   /* 仅引用，报错时拼 文件:行:列 */
    IrMethod *methods;
    int method_count;
} IrProgram;
```

#### 怎么建出来

解析器先在 token 流里找 `class` + 标识符，再跳进类体的 `{…}`，循环识别「修饰符 + 返回类型 + 方法名」，每碰到一个方法就 `realloc` 扩 `methods` 数组：

```c
int parse_program(const Token *t, int n, const char *src_name, IrProgram *p);
```

- 当前实现：**一个文件一个 class**，没有包名、没有字段、没有嵌套类
- `src_name` 不拷贝，生命周期由调用方保证（通常是命令行路径）
- 失败时返回 -1；成功路径上 `compiler.c` 在 codegen / dump JSON 之后调用 `ir_free(p)` 整树释放

#### 为什么需要这一层

代码生成要知道「往哪个类文件里写方法」「类名叫什么」。没有 `IrProgram`，方法列表就没有归属；有了它，后面的 `cg_find_method(program, name)` 才能做同文件内的调用解析。

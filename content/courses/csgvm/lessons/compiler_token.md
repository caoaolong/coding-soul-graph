### 词元

> 词法分析把字符流切成一个个 token：`Token` 记录「属于哪一类 + 原文是什么 + 在第几行第几列」，`TokenList` 则是这些 Token 的连续数组加元素个数。之后的语法分析只读这个数组，再也不碰原始字符。

#### 两个结构体

![源码切分为 TokenList 数组，单个 Token 的四个字段](images/compiler_token.svg)

```c
typedef enum { TK_IDENT, TK_NUMBER, TK_LITERAL, TK_SYMBOL, TK_EOF } TokenKind;

typedef struct {
    TokenKind kind;
    char *text;   /* owned by the token list */
    int line;     /* 1-based */
    int col;      /* 1-based */
} Token;

typedef struct {
    Token *items;
    int count;
} TokenList;
```

- 只有 5 个 kind，**没有 `TK_KEYWORD`** —— `int`、`if`、`class` 全都落进 `TK_IDENT`，由语法分析按文本判定
- `items` 指向一段连续内存，下标即源码顺序，`count` 是已用的格数
- `TokenList` 不含容量字段，`cap` 只活在 lexer 内部，扩容完就丢掉了

#### 一次切分

源码 `int sum = a + 10;` 切出来是这样：

| # | text | kind | line:col |
|---|---|---|---|
| 0 | `int` | `TK_IDENT` | 1:1 |
| 1 | `sum` | `TK_IDENT` | 1:5 |
| 2 | `=` | `TK_SYMBOL` | 1:9 |
| 3 | `a` | `TK_IDENT` | 1:11 |
| 4 | `+` | `TK_SYMBOL` | 1:13 |
| 5 | `10` | `TK_NUMBER` | 1:15 |
| 6 | `;` | `TK_SYMBOL` | 1:17 |
| 7 | `""`（空串） | `TK_EOF` | 1:18 |

- 空格、换行、`//` 与 `/* */` 注释在这一步就被吃掉，不产生 token
- 结尾一定会补一个空文本的 `TK_EOF`，给解析器一个「安全落脚点」

#### 四类 token 的边界

| kind | 识别规则 | 容易踩的地方 |
|---|---|---|
| `TK_IDENT` | `[A-Za-z_$]` 开头，后续可接数字 | 关键字不做特殊标记 |
| `TK_NUMBER` | 只吃连续十进制数字 | `0x1F`、`3.14` 会被拆成多个 token |
| `TK_LITERAL` | `"…"` 与 `'…'` 整段，**保留引号** | 转义只跳过、不解码，`"\n"` 原样存两个字符 |
| `TK_SYMBOL` | 每次只吃 1 个字符 | `==`、`<=`、`++` 都是两个 token |

负号也属于 `TK_SYMBOL`：`int d = -b;` 里 `-` 和 `b` 是分开的两个词元，由表达式解析去组装一元运算。

`==` 被拆开不是缺陷。语法分析用 `accept2` 一次吃掉两个相邻词元，既省掉词法阶段的前瞻，也不必为每个多字符运算符维护一张表：

```c
if (accept2(ps, "<", "=")) op = CMP_LE;
else if (accept2(ps, ">", "=")) op = CMP_GE;
else if (accept2(ps, "=", "=")) op = CMP_EQ;
else if (accept2(ps, "!", "=")) op = CMP_NE;
```

#### 位置信息

- `line`、`col` 都从 1 开始，`col` 取 token 首字符所在列（不是结束处）
- 报错不必回查源码，直接拼一串：`fprintf(stderr, "%s:%d:%d: error: %s\n", src_name, line, col, msg)`
- 词法错误与语法错误因此长得一模一样，用户看到的都是 `文件:行:列: error: …`

#### 生命周期

```c
TokenList tokens;
memset(&tokens, 0, sizeof(tokens));
if (lex_source(text, src_path, &tokens) != 0) {
    lex_free(&tokens);      /* 失败时是空表，调用方照样可以调 */
    return -1;
}

parse_program(tokens.items, tokens.count, src_path, &program);
lex_free(&tokens);          /* 语法分析只读，用完立刻销毁 */
```

- `text` 是每个 token 各自 `malloc` 的副本，所以源码缓冲区可以在切分完就地 `free`
- `lex_free` 先逐个释放 `text`，再释放 `items`，最后把字段清零 —— 重复调用是安全的
- 切分失败时 lexer 自己把已攒的 token 全部释放再返回 -1，`out` 保持原样（空表）
- 传给语法分析的是 `const Token *` + `count`：数组只读、长度显式，比整个 `TokenList` 传进去更难越界

#### 为什么用数组而不是链表

- 语法分析满是 `pos + 1`、`pos + 2` 的前瞻（`accept2`、`a.b` 的判定），连续内存一步跳到位
- 切完就不再增删，只按 `count` 卡边界即可；链表要多存一圈指针，缓存局部性还更差
- 解析器全程只持有一个 `pos` 下标，回溯时把它改回旧值就行 —— 数组天然支持这种「走一步看一步」

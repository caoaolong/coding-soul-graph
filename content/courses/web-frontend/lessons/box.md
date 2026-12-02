# 盒模型与布局

每个元素都是盒子：内容、内边距、边框、外边距。

## 布局工具

- Flexbox：一维排布
- Grid：二维网格
- `gap`、对齐与换行

```css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1rem;
}
```

# DOM 操作

DOM 是 HTML 在内存中的树。JS 可以查询、修改节点并监听事件。

```js
const btn = document.querySelector("#learn");
btn?.addEventListener("click", () => {
  document.body.dataset.theme = "focus";
});
```

先会选节点、改内容、绑事件，再谈框架。

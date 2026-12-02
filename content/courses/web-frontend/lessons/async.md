# 异步与请求

网络请求是异步的。用 `fetch` + `async/await` 读取接口数据。

```js
async function loadCourse(id) {
  const res = await fetch(`/api/courses/${id}`);
  if (!res.ok) throw new Error("加载失败");
  return res.json();
}
```

理解 Promise 与错误处理后，就能对接真实后端或静态 JSON。

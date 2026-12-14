### HTTP 服务

> make 产物 `csdbm` 用 mongoose 起单机服务：一个库路径绑定一个端口，吃 `POST /sql` 出 JSON，也吃 `POST /graphql` 出 GraphQL 响应。

```
csdbm <库.csdb> --serve <port>
  GET  /health                    -> {"ok":1,"service":"csdb"}
  POST /sql {"sql":"SELECT ..."}  -> {"ok":1,"rows":[CSV行...],"count":N,"extra":"..."}
  POST /graphql {"query":"{ student(id: 1) { id name } }"}
                                  -> {"data":{"student":{"id":1,"name":"..."}}}
失败                          -> SQL: {"ok":0,"error":"..."}；GraphQL: {"errors":[{"message":"..."}]}
```

- GraphQL 只支持子集：`students(id/first)` 列表、`student(id)` 单查，变更走 `insertStudent` / `updateStudent` / `deleteStudent`；字段选择集决定响应投影，未知字段在解析期拒绝；变量定义与 `variables` 注入已支持（仅标量，含默认值）
- 列表无 `first` 时默认返回前 100 行（上限 1000），避免一次拉回百万行

- 每次执行前先 `wal_recover`，再解析、再执行；`--serve` 启动时也恢复一次
- 请求体从 `{"sql":"..."}` 里手写提取（教学够用，不算完整 JSON 解析器）；CORS 全开供本地网页
- 写类语句经同一执行链落 WAL，HTTP 层不另开事务

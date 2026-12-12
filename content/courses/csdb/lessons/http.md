### HTTP 服务

> make 产物 `csdbm` 用 mongoose 起单机服务：一个库路径绑定一个端口，吃 `POST /sql` 出 JSON。

```
csdbm <库.csdb> --serve <port>
  GET  /health                    -> {"ok":1,"service":"csdb"}
  POST /sql {"sql":"SELECT ..."}  -> {"ok":1,"rows":[CSV行...],"count":N,"extra":"..."}
失败                          -> {"ok":0,"error":"..."}
```

- 每次执行前先 `wal_recover`，再解析、再执行；`--serve` 启动时也恢复一次
- 请求体从 `{"sql":"..."}` 里手写提取（教学够用，不算完整 JSON 解析器）；CORS 全开供本地网页
- 写类语句经同一执行链落 WAL，HTTP 层不另开事务

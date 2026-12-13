#!/bin/sh
# 仓库自检：静态校验 + 数据层逻辑测试。
# 运行：sh tests/run-all.sh
# 退出码非 0 表示存在失败项，可用于 CI 拦截。
set -e
cd "$(dirname "$0")/.."

echo "=== 1) JSON 严格解析 ==="
for f in app.json project.config.json sitemap.json pages/index/index.json package.json; do
    node -e "JSON.parse(require('fs').readFileSync('$f','utf8')); console.log('  OK  $f')"
done

echo "=== 2) JS 语法检查 ==="
for f in app.js pages/index/index.js utils/daily-store.js utils/note-store.js tests/store.test.js; do
    node --check "$f"
    echo "  OK  $f"
done

echo "=== 3) WXML 违规用法扫描（WXML 不支持函数调用/箭头/可选链/DOM）==="
if grep -nE '=>|\?\.|\?\?|localStorage|document\.|window\.|fetch\(|<div|<span|function\(' pages/index/index.wxml; then
    echo "  FAIL  WXML 存在违规用法" >&2
    exit 1
else
    echo "  OK  WXML 无违规表达式/标签"
fi

echo "=== 4) 依赖与文件存在性 ==="
test -f utils/daily-store.js
test -f utils/note-store.js
# CI 只跑静态校验与纯逻辑测试，不装 npm 依赖（app.js 的统计 SDK 只在真机运行时才需要）
if [ -d node_modules/@tencent-ai/workbuddy-analytics ]; then
    echo "  OK  数据层文件齐全，访问统计依赖已安装"
else
    echo "  OK  数据层文件齐全（node_modules 未安装，跳过统计依赖检查）"
fi

echo "=== 5) lazyCodeLoading 配置 ==="
grep -q '"lazyCodeLoading": "requiredComponents"' app.json
echo "  OK  lazyCodeLoading 已设置"

echo "=== 6) pages 声明与文件对应 ==="
node -e "const a=require('./app.json'); const fs=require('fs'); a.pages.forEach(p=>{['wxml','js','json'].forEach(e=>{if(!fs.existsSync(p+'.'+e)) throw new Error('missing '+p+'.'+e)})}); console.log('  OK  pages 文件齐全: '+a.pages.join(','))"

echo "=== 7) 数据层逻辑测试 ==="
node tests/store.test.js

echo "=== 8) 演示页 DOM 交互测试 ==="
node tests/demo-dom-test.js

echo "=== 9) 演示页零外部资源检查 ==="
if grep -qE 'src="https?://|href="https?://|@import|url\(https?://' demo/index.html; then
    echo "  FAIL  演示页存在外部资源引用" >&2
    exit 1
else
    echo "  OK  演示页零外部资源引用"
fi

echo ""
echo "ALL CHECKS PASSED"
